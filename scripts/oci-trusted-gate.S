/* Linux x86-64 fixture init. The verified ELF has a single RX segment, no
 * interpreter and no writable static state. The platform fixes cwd=/, argv,
 * stdio and a private AF_UNIX/SOCK_SEQPACKET channel on fd 3. */
.intel_syntax noprefix
.text
.ifdef SCANNER
.set SHFMT, 1
.endif
.global _start
.equ channel, 3
.equ payload_fd, 13
.equ iov, 56                 /* msghdr is at rsp; one iovec follows */
.equ control, 72             /* large enough for 15 descriptor numbers */
.equ buf, 160
.equ space, 704
_start:
.ifdef SHFMT
    /* The OCI configurator supplies one reviewed dialect argument. Its
     * exact value is checked on the held init before the host releases it. */
    cmp QWORD PTR [rsp], 3
    jne fail
    mov r14, [rsp + 24]
.else
    cmp QWORD PTR [rsp], 2
.endif
    jne fail
    mov rdi, [rsp + 8]
    lea rsi, [rip + gate_name]
    call equal
    jne fail
    mov rdi, [rsp + 16]
    lea rsi, [rip + sample_name]
    call equal
    lea r15, [rip + sample_name]
    je setup
    mov rdi, [rsp + 16]
    lea rsi, [rip + probe_name]
    call equal
    lea r15, [rip + probe_name]
    je setup
    mov rdi, [rsp + 16]
    lea rsi, [rip + leader_name]
    call equal
    jne fail
    lea r15, [rip + leader_name]
setup:
    /* All fields of msghdr and its padding start at zero. */
    sub rsp, space
    mov rdi, rsp
    xor eax, eax
    mov ecx, space / 8
    rep stosq

    /* /proc/self/fd must contain only standard streams, the channel and
     * this enumeration FD. Check to EOF, including sparse high numbers. */
    lea rsi, [rip + fd_directory]
    mov edx, 0xb0000                 /* O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC */
    call open_ro
    cmp rax, 4
    jne fail
dir_read:
    mov edi, 4
    lea rsi, [rsp + buf]
    mov edx, 512
    mov eax, 217                     /* getdents64 */
    syscall
    test rax, rax
    js fail
    jz dir_done
    lea rbx, [rsi + rax]
dir_entry:
    movzx ecx, WORD PTR [rsi + 16]
    cmp ecx, 21
    jb fail
    lea rdx, [rsi + rcx]
    cmp rdx, rbx
    ja fail
    movzx eax, BYTE PTR [rsi + 19]
    cmp al, '.'
    jne numeric
    cmp BYTE PTR [rsi + 20], 0
    je next
    cmp WORD PTR [rsi + 20], 46
    jne fail
    jmp next
numeric:
    sub al, '0'
    cmp al, 4
    ja fail
    cmp BYTE PTR [rsi + 20], 0
    jne fail
next:
    mov rsi, rdx
    cmp rsi, rbx
    jb dir_entry
    jmp dir_read
dir_done:
    mov edi, 4
    call close_fd

    /* Invalid syscall arguments cannot affect the host if the expected OCI
     * EPERM filter is absent. Require the initial policy's actual denials. */
    mov edi, -1
    xor esi, esi
    xor edx, edx
    mov eax, 41                      /* socket(-1, 0, 0) */
    syscall
    cmp rax, -1
    jne fail
    mov edi, -1
    mov esi, 0x10000000              /* setns(-1, CLONE_NEWUSER) */
    mov eax, 308
    syscall
    cmp rax, -1
    jne fail
    lea rdi, [rip + empty]
    mov rsi, rdi
    mov rdx, rdi
    xor r10d, r10d
    xor r8d, r8d
    mov eax, 165                     /* mount("", "", "", 0, NULL) */
    syscall
    cmp rax, -1
    jne fail

    /* One record and one SCM_RIGHTS containing the fixed ordered inventory.
     * All opens occur here in init's own namespaces and credentials. */
    lea r12, [rip + paths]
    mov ebx, 4
open_next:
    movsxd rsi, DWORD PTR [r12]
    add rsi, r12
    mov edx, [r12 + 4]
    cmp ebx, payload_fd
    jne fixed_path
 .ifdef SCANNER
    mov rsi, r15                     /* absolute in scanner cwd=/inputs */
 .else
    lea rsi, [r15 + 1]               /* fixed probe or sample in cwd=/ */
 .endif
fixed_path:
    call open_ro
    cmp eax, ebx
    jne fail
    mov DWORD PTR [rsp + control + rbx*4], ebx /* first fd at cmsg_data + 0 */
    add r12, 8
    inc ebx
    cmp ebx, 19
    jne open_next

    lea rax, [rsp + iov]
    mov [rsp + 16], rax
    mov QWORD PTR [rsp + 24], 1
    lea rax, [rsp + control]
    mov [rsp + 32], rax
    mov QWORD PTR [rsp + 40], 80     /* CMSG_SPACE(15 * sizeof(int)) */
    mov QWORD PTR [rsp + control], 76
    mov DWORD PTR [rsp + control + 8], 1     /* SOL_SOCKET */
    mov DWORD PTR [rsp + control + 12], 1    /* SCM_RIGHTS */
    lea rax, [rip + observation]
    mov [rsp + iov], rax
    mov QWORD PTR [rsp + iov + 8], 7
    mov edi, channel
    mov rsi, rsp
    mov edx, 0x4000                  /* MSG_NOSIGNAL */
    mov eax, 46                      /* sendmsg */
    syscall
    cmp rax, 7
    jne fail
    mov edi, channel
    mov esi, 1                       /* SHUT_WR: no further evidence frames */
    mov eax, 48
    syscall
    test rax, rax
    jne fail
    mov edi, 4
    mov esi, payload_fd - 1
    call close_fds
    mov edi, payload_fd + 1
    mov esi, -1
    call close_fds

    /* SCM_CREDENTIALS is automatic on both endpoints. It distinguishes even
     * an empty datagram from EOF. The confined view of the coordinator's PID
     * may be zero. Only the coordinator holds the release endpoint. */
    lea rax, [rsp + buf]
    mov [rsp + iov], rax
    call receive
    cmp rax, 7
    jne fail
    cmp DWORD PTR [rsp + buf], 0x3149434f  /* OCI1 */
    jne fail
    cmp WORD PTR [rsp + buf + 4], 0x5552   /* RU */
    jne fail
    cmp BYTE PTR [rsp + buf + 6], 'N'
    jne fail
    cmp QWORD PTR [rsp + 40], 32
    jne fail
    cmp QWORD PTR [rsp + control], 28   /* CMSG_LEN(sizeof(struct ucred)) */
    jne fail
    cmp DWORD PTR [rsp + control + 8], 1
    jne fail
    cmp DWORD PTR [rsp + control + 12], 2  /* SCM_CREDENTIALS */
    jne fail
    call receive
    test rax, rax
    jne fail
    cmp QWORD PTR [rsp + 40], 0
    jne fail
    mov edi, channel
    call close_fd

released:
    /* Only the supervised fixture forks. PID 1 closes all its descriptors
     * and reaps the namespace. The host observes the fork before either task
     * continues. The direct child owns the verified CLOEXEC target. */
    lea rax, [rip + leader_name]
    cmp rax, r15
    jne original_filter
    mov eax, 57                      /* fork */
    syscall
    test rax, rax
    js fail
    jz leader_filter
    xor edi, edi
    mov esi, -1
    call close_fds
reap:
    mov edi, -1
    xor esi, esi
    xor edx, edx
    xor r10d, r10d
    mov eax, 61                      /* wait4(-1) */
    syscall
    test rax, rax
    jg reap
    cmp rax, -4                      /* EINTR */
    je reap
    cmp rax, -10                     /* ECHILD */
    jne fail
    xor edi, edi
    mov eax, 60
    syscall

leader_filter:
.ifdef SHFMT
    movzx eax, WORD PTR [rip + shfmt_policy]
    mov WORD PTR [rsp], ax
    lea rax, [rip + shfmt_policy + 8]
.else
    lea rax, [rip + load_filter]
    mov WORD PTR [rsp], (load_end - load_filter) / 8
.endif
    jmp install_filter
original_filter:
    /* Stack an allowlist dedicated to the final fixtures. No communication,
     * poll, seccomp installation, socket creation or management syscall. */
    mov WORD PTR [rsp], (filter_end - filter) / 8
    lea rax, [rip + filter]
install_filter:
    mov [rsp + 8], rax
    mov edi, 1                       /* SECCOMP_SET_MODE_FILTER */
    xor esi, esi
    mov rdx, rsp
    mov eax, 317
    syscall
    test rax, rax
    jne fail

    /* The child names its still-open O_CLOEXEC executable through private
     * procfs. The kernel closes that fd on successful native exec. binfmt's
     * ancestor control needs a reopenable /sample in the verified RO root. */
    lea rdi, [rip + sample_name]
    cmp r15, rdi
    je ancestor
    lea rdi, [rip + payload_link]
    jmp execute
ancestor:
    mov edi, payload_fd
    call close_fd
    lea rdi, [rip + sample_name]
execute:
    push 0
.ifdef SHFMT
    lea rax, [rip + go_procs]
    push rax
    mov rdx, rsp
    push 0
.ifdef SCANNER
    push r14                         /* literal verified operand */
    lea rbx, [rip + scanner_args]
    mov ecx, 14
scanner_argv:
    movsxd rax, DWORD PTR [rbx]
    add rax, rbx
    push rax
    add rbx, 4
    loop scanner_argv
.else
    lea rax, [rip + source_operand]
    push rax
    lea rax, [rip + end_flags]
    push rax
    lea rax, [rip + indent]
    push rax
    push r14
.endif
.else
    mov rdx, rsp                     /* empty environment */
.endif
    push r15
    mov rsi, rsp                     /* fixed argv, including argv[0] */
    mov eax, 59                      /* execve, no shell fallback */
    syscall
    /* Only interpreted by the host if there was no kernel exec event. */
    cmp rax, -8                      /* ENOEXEC */
    je bad_format
    cmp rax, -2                      /* ENOENT on the already-held ELF */
    jne fail
    mov edi, 122
    jmp exit_error
bad_format:
    mov edi, 121
    jmp exit_error
fail:
    mov edi, 1
exit_error:
    mov eax, 60
    syscall
    ud2
equal:
    mov al, [rdi]
    cmp al, [rsi]
    jne compared
    inc rdi
    inc rsi
    test al, al
    jne equal
compared:
    ret
open_ro:
    mov edi, -100                    /* AT_FDCWD */
    xor r10d, r10d
    mov eax, 257
    syscall
    ret
close_fd:
    mov eax, 3
    syscall
    test rax, rax
    jne fail
    ret
close_fds:
    xor edx, edx
    mov eax, 436                     /* close_range */
    syscall
    test rax, rax
    jne fail
    ret
receive:
    /* A separate deadline on each of the two expected receives. Syscalls
     * interrupted, timed out, or reporting any truncation refuse execution. */
    mov DWORD PTR [rsp + 8 + buf + 16], channel
    mov DWORD PTR [rsp + 8 + buf + 20], 1     /* pollfd events=POLLIN */
    lea rdi, [rsp + 8 + buf + 16]
    mov esi, 1
    mov edx, 4000
    mov eax, 7
    syscall
    cmp eax, 1
    jne fail
    mov QWORD PTR [rsp + 8 + 40], 32
    lea rsi, [rsp + 8]
    mov edi, channel
    xor edx, edx
    mov eax, 47                      /* recvmsg */
    syscall
    cmp DWORD PTR [rsp + 8 + 48], 0
    jne fail
    ret

gate_name: .asciz "/gate"
leader_name: .asciz "/leader"
probe_name: .asciz "/probe"
sample_name: .asciz "/sample"
fd_directory: .asciz "/proc/self/fd"
payload_link: .asciz "/proc/self/fd/13"
empty: .byte 0
observation: .ascii "OCI1OBS"
.macro handle path, flags=0x80000
    .long \path - .
    .long \flags
.endm
paths:
    handle mnt_ns
    handle user_ns
    handle net_ns
    handle pid_ns
    handle cgroup_ns
    handle uts_ns
    handle ipc_ns
    handle root, 0xb0000
    handle exe
    handle empty, 0xa0000            /* path selected from the fixed argv */
    handle mountinfo
    handle netdev
    handle label
    handle maps
    handle registry, 0xb0000
mnt_ns: .asciz "/proc/self/ns/mnt"
user_ns: .asciz "/proc/self/ns/user"
net_ns: .asciz "/proc/self/ns/net"
pid_ns: .asciz "/proc/self/ns/pid"
cgroup_ns: .asciz "/proc/self/ns/cgroup"
uts_ns: .asciz "/proc/self/ns/uts"
ipc_ns: .asciz "/proc/self/ns/ipc"
root: .asciz "/"
exe: .asciz "/proc/self/exe"
mountinfo: .asciz "/proc/self/mountinfo"
netdev: .asciz "/proc/self/net/dev"
label: .asciz "/proc/self/attr/apparmor/current"
maps: .asciz "/proc/self/maps"
.ifdef SCANNER
registry: .asciz "/formats"
.else
registry: .asciz "formats"           /* cwd=/ */

.endif

/* Classic BPF over struct seccomp_data, native architecture only. */
.macro stmt op, k
    .short \op
    .byte 0, 0
    .long \k
.endm
.macro match k, target
    .short 0x15                      /* JEQ K */
    .byte (\target - . - 6) / 8, 0
    .long \k
.endm
.balign 8
filter:
    stmt 0x20, 4                     /* seccomp_data.arch */
    match 0xc000003e, native
    stmt 0x06, 0x80000000            /* KILL_PROCESS on an unsupported ABI */
native:
    stmt 0x20, 0                     /* seccomp_data.nr */
    match 1, allow                   /* write */
    match 3, allow                   /* close */
    match 59, allow                  /* execve */
    match 60, allow                  /* exit */
    match 125, allow                 /* capget */
    match 217, allow                 /* getdents64 */
    match 257, allow                 /* openat */
    match 157, prctl                 /* prctl, reviewed queries only */
    stmt 0x06, 0x50001               /* ERRNO(EPERM), including x32 */
prctl:
    stmt 0x20, 16                    /* args[0], option */
    match 23, allow                  /* PR_CAPBSET_READ */
    match 39, allow                  /* PR_GET_NO_NEW_PRIVS */
    match 21, allow                  /* PR_GET_SECCOMP */
    match 47, ambient                /* PR_CAP_AMBIENT */
    stmt 0x06, 0x50001
ambient:
    stmt 0x20, 24                    /* args[1], operation */
    match 1, allow                   /* PR_CAP_AMBIENT_IS_SET */
    stmt 0x06, 0x50001
allow:
    stmt 0x06, 0x7fff0000            /* ALLOW subject to inherited filters */
filter_end:

/* Final finite-load fixture policy. No sockets, signals, ptrace, new
 * namespaces, manager access or executable mappings. */
load_filter:
    stmt 0x20, 4
    match 0xc000003e, load_native
    stmt 0x06, 0x80000000
load_native:
    stmt 0x20, 0
    match 1, load_allow              /* write */
    match 3, load_allow              /* close */
    match 35, load_allow             /* nanosleep */
    match 57, load_allow             /* fork */
    match 59, load_allow             /* execve */
    match 60, load_allow             /* exit */
    match 61, load_allow             /* wait4 */
    match 257, load_allow            /* openat */
    match 14, load_allow             /* rt_sigprocmask */
    match 9, load_mmap
    stmt 0x06, 0x50001
load_mmap:
    stmt 0x20, 32                    /* PROT_READ | PROT_WRITE */
    match 3, load_flags
    stmt 0x06, 0x50001
load_flags:
    stmt 0x20, 40                    /* MAP_PRIVATE | MAP_ANONYMOUS */
    match 0x22, load_allow
    stmt 0x06, 0x50001
load_allow:
    stmt 0x06, 0x7fff0000
load_end:

.ifdef SHFMT
go_procs: .asciz "GOMAXPROCS=1"
source_operand: .asciz "inputs/-check file"
end_flags: .asciz "--"
indent: .asciz "-i=0"
.balign 8
/* oci_shfmt.py appends the reviewed filter length, padding and instructions. */
.ifdef SCANNER
scanner_arg0: .asciz "dir"
scanner_arg1: .asciz "--config"
scanner_arg2: .asciz "../scanner.toml"
scanner_arg3: .asciz "--gitleaks-ignore-path"
scanner_arg4: .asciz "../absent"
scanner_arg5: .asciz "--ignore-gitleaks-allow"
scanner_arg6: .asciz "--redact=100"
scanner_arg7: .asciz "--no-banner"
scanner_arg8: .asciz "--exit-code=23"
scanner_arg9: .asciz "--max-decode-depth=5"
scanner_arg10: .asciz "--max-archive-depth=0"
scanner_arg11: .asciz "--max-target-megabytes=0"
scanner_arg12: .asciz "--no-color"
scanner_arg13: .asciz "--"
scanner_args:
    .long scanner_arg13 - .
    .long scanner_arg12 - .
    .long scanner_arg11 - .
    .long scanner_arg10 - .
    .long scanner_arg9 - .
    .long scanner_arg8 - .
    .long scanner_arg7 - .
    .long scanner_arg6 - .
    .long scanner_arg5 - .
    .long scanner_arg4 - .
    .long scanner_arg3 - .
    .long scanner_arg2 - .
    .long scanner_arg1 - .
    .long scanner_arg0 - .
.balign 8
.endif
shfmt_policy:
.endif
