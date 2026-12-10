/* Linux x86-64, fixed native fixture. All addresses are relative to this .text.
 * It reports only checks made after the final workload exec. The host proves
 * the registry identity, contents, lineage and refusal case independently. */
.intel_syntax noprefix
.text
_start:
    /* capget(version 3, self) returns two sets of three 32-bit masks. */
    sub rsp, 32
    mov QWORD PTR [rsp], 0x20080522
    mov rdi, rsp
    lea rsi, [rsp + 8]
    mov eax, 125
    syscall
    test rax, rax
    jne fail
    mov rax, [rsp + 8]
    or rax, [rsp + 16]
    or rax, [rsp + 24]
    jne fail
    /* Bounding and ambient sets are separate from the capget masks. */
    xor r12d, r12d
capability:
    mov edi, 23                       /* PR_CAPBSET_READ */
    mov esi, r12d
    call prctl
    cmp rax, -22                      /* EINVAL above the last capability */
    je limits
    test rax, rax
    jne fail
    mov edi, 47                       /* PR_CAP_AMBIENT, IS_SET */
    mov esi, 1
    mov edx, r12d
    xor r10d, r10d
    xor r8d, r8d
    mov eax, 157
    syscall
    test rax, rax
    jne fail
    inc r12d
    cmp r12d, 65
    jb capability
    jmp fail
limits:
    cmp r12d, 40                      /* includes CAP_SYS_ADMIN and CAP_BPF */
    jb fail
    mov edi, 39                       /* PR_GET_NO_NEW_PRIVS */
    xor esi, esi
    call prctl
    cmp rax, 1
    jne fail
    mov edi, 21                       /* PR_GET_SECCOMP, filter mode */
    call prctl
    cmp rax, 2
    jne fail
    lea rsi, [rip + credentials]
    mov edx, credentials_end - credentials
    call report

    /* With just stdio our own fd directory opens as fd 3. Enumerate
     * to EOF because inherited descriptors could have gaps. */
    mov edi, -100
    lea rsi, [rip + fd_directory]
    mov edx, 0xb0000                  /* O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC */
    xor r10d, r10d
    mov eax, 257
    syscall
    cmp rax, 3
    jne fail
    sub rsp, 512
directory_read:
    mov edi, 3
    mov rsi, rsp
    mov edx, 512
    mov eax, 217                      /* getdents64 */
    syscall
    test rax, rax
    js fail
    jz directory_end
    lea r12, [rsp + rax]
    mov r13, rsp
directory_entry:
    /* linux_dirent64 d_reclen (offset 16), d_name (offset 19). */
    movzx edx, WORD PTR [r13 + 16]
    cmp edx, 21
    jb fail
    lea r14, [r13 + rdx]
    cmp r14, r12
    ja fail
    movzx eax, BYTE PTR [r13 + 19]
    cmp al, '.'
    je dot
    sub al, '0'
    cmp al, 3
    ja fail
    cmp BYTE PTR [r13 + 20], 0
    jne fail
    jmp next_entry
dot:
    cmp BYTE PTR [r13 + 20], 0
    je next_entry
    cmp WORD PTR [r13 + 20], 46       /* second dot followed by NUL */
    jne fail
next_entry:
    mov r13, r14
    cmp r13, r12
    jb directory_entry
    jmp directory_read
directory_end:
    add rsp, 512
    mov edi, 3
    mov eax, 3                        /* close */
    syscall
    test rax, rax
    jne fail
    lea rsi, [rip + descriptors]
    mov edx, descriptors_end - descriptors
    call report

    /* Every call added for the gate is denied after exec. Use harmless
     * arguments admitted by the initial OCI filter. The directory check
     * above established that fd 3 was closed. */
    mov edi, 3
    xor esi, esi
    mov edx, 0x4000                   /* MSG_NOSIGNAL */
    mov eax, 46                       /* sendmsg */
    syscall
    cmp rax, -1
    jne fail
    xor edx, edx
    mov eax, 47                       /* recvmsg */
    syscall
    cmp rax, -1
    jne fail
    mov esi, 1                        /* SHUT_WR */
    mov eax, 48                       /* shutdown */
    syscall
    cmp rax, -1
    jne fail
    xor edi, edi
    xor esi, esi
    mov eax, 7                        /* poll(NULL, 0, 0) */
    syscall
    cmp rax, -1
    jne fail
    mov edi, 1
    mov eax, 317                      /* SECCOMP_SET_MODE_FILTER, 0, NULL */
    syscall
    cmp rax, -1
    jne fail
    lea rsi, [rip + gate_denied]
    mov edx, gate_denied_end - gate_denied
    call report

    /* Attempt an open only. Even an unexpectedly permissive mount cannot
     * receive a registration from this program. */
    mov edi, -100                     /* AT_FDCWD */
    lea rsi, [rip + registration]
    mov edx, 0xA0001                  /* O_CLOEXEC | O_NOFOLLOW | O_WRONLY */
    xor r10d, r10d
    mov eax, 257                      /* openat */
    syscall
    cmp rax, -30                      /* EROFS */
    jne fail
    lea rsi, [rip + denied]
    mov edx, denied_end - denied
    call report

    mov edi, 0x10000000               /* unshare(CLONE_NEWUSER) */
    mov eax, 272
    syscall
    cmp rax, -1                       /* EPERM */
    jne fail
    mov edi, -1                       /* setns with invalid FD is harmless */
    mov esi, 0x10000000
    mov eax, 308
    syscall
    cmp rax, -1
    jne fail

    /* An empty target cannot name a mountpoint even if a filter regresses.
     * Require the explicit policy denial before ordinary path resolution. */
    lea rdi, [rip + empty]
    mov rsi, rdi
    mov rdx, rdi
    xor r10d, r10d
    xor r8d, r8d
    mov eax, 165                      /* mount */
    syscall
    cmp rax, -1
    jne fail
    mov r10d, 33                      /* MS_REMOUNT | MS_RDONLY */
    mov eax, 165
    syscall
    cmp rax, -1
    jne fail
    lea rsi, [rip + restricted]
    mov edx, restricted_end - restricted
    call report

    /* Direct execve, with no fall-back through a shell. If the outer
     * registration is inherited the interpreter replaces the current image
     * and can never emit the following ENOEXEC observation. */
    lea rdi, [rip + sample]
    push 0
    mov rdx, rsp
    push rdi
    mov rsi, rsp
    mov eax, 59
    syscall
    cmp rax, -8                       /* ENOEXEC */
    jne fail
    lea rsi, [rip + rejected]
    mov edx, rejected_end - rejected
    call report
    xor edi, edi
    jmp terminate
prctl:
    xor edx, edx
    xor r10d, r10d
    xor r8d, r8d
    mov eax, 157
    syscall
    ret
report:
    mov edi, 1
    mov eax, 1                        /* write */
    syscall
    cmp rax, rdx
    jne fail
    ret
fail:
    mov edi, 1
terminate:
    mov eax, 60                       /* exit */
    syscall
    ud2
fd_directory: .asciz "/proc/self/fd"
registration: .asciz "/formats/register"
sample: .asciz "/sample"
empty: .byte 0
credentials: .ascii "credentials=passed\n"
credentials_end:
descriptors: .ascii "descriptors=stdio\n"
descriptors_end:
gate_denied: .ascii "helper_syscalls=denied\n"
gate_denied_end:
denied: .ascii "register=erofs\n"
denied_end:
restricted: .ascii "mount_namespace=denied\n"
restricted_end:
rejected: .ascii "sample=enoexec\nci-workload-marker\n"
rejected_end:
