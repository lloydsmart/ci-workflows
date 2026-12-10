/* Independent, finite Linux x86-64 payloads. Each build selects one case.
 * No libc, ELF interpreter or input from the checkout. */
.intel_syntax noprefix
.text
.global _start
_start:
.ifdef streams
    mov edi, 1
    call write_four
    mov edi, 2
    call write_four
.endif
.ifdef same_status
    mov edi, 121
    jmp exit
.endif
.ifdef nonzero
    mov edi, 143
    jmp exit
.endif
.ifdef signalled
    ud2
.endif
.ifdef descendant
    mov eax, 57
    syscall
    test rax, rax
    js failed
    jnz ok
    mov edi, 2                       /* Only stdout remains open. */
    mov eax, 3
    syscall
    jmp sleep
.endif
.ifdef term
    mov edi, 1
    call write_four
    jmp sleep
.endif
.ifdef cancel
    /* Block SIGTERM before announcing readiness. The observer must see the
     * grace period elapse. Only rt_sigprocmask(SIG_BLOCK) is needed here. */
    push 0x4000
    mov rsi, rsp
    xor edi, edi
    xor edx, edx
    mov r10d, 8
    mov eax, 14
    syscall
    test rax, rax
    jne failed
    mov edi, 1
    call write_four
    jmp sleep
.endif
.ifdef cpu
    mov ecx, 800000000
1:  sub ecx, 1
    jne 1b
.endif
.ifdef memory
    xor edi, edi
    mov esi, 104857600
    mov edx, 3
    mov r10d, 0x22
    mov r8, -1
    xor r9d, r9d
    mov eax, 9
    syscall
    test rax, rax
    js failed
    mov ecx, 25600
1:  mov BYTE PTR [rax], 1
    add rax, 4096
    loop 1b
    jmp failed                       /* Must reach the 96 MiB cgroup limit. */
.endif
.ifdef tasks
    mov ebx, 22                      /* Non-recursive; each child only sleeps. */
1:  mov eax, 57
    syscall
    cmp rax, -11                     /* EAGAIN */
    je drain
    test rax, rax
    js failed
    jz sleep
    dec ebx
    jnz 1b
    jmp failed
drain:
    mov edi, -1
    xor esi, esi
    xor edx, edx
    xor r10d, r10d
    mov eax, 61
    syscall
    test rax, rax
    jg drain
    cmp rax, -10
    jne failed
.endif
.ifdef scratch
    mov edi, -100
    lea rsi, [rip + scratch_file]
    mov edx, 0xc1                     /* O_EXCL | O_CREAT | O_WRONLY */
    mov r10d, 384
    mov eax, 257
    syscall
    test rax, rax
    js failed
    mov r12d, eax
    sub rsp, 4096
    /* The root and fill file occupy two of sixteen inodes. */
    mov ebx, 0
    lea rax, [rip + scratch_slot]
    mov rdx, [rax]
    mov [rsp], rdx
    mov edx, [rax + 8]
    mov [rsp + 8], edx
inode:
    mov BYTE PTR [rsp + 10], bl
    add BYTE PTR [rsp + 10], 'A'
    mov edi, -100
    mov rsi, rsp
    mov edx, 0xc1
    mov r10d, 384
    mov eax, 257
    syscall
    cmp rax, -28
    je inodes_full
    test rax, rax
    js failed
    mov edi, eax
    mov eax, 3
    syscall
    inc ebx
    cmp ebx, 16
    jb inode
    jmp failed
inodes_full:
    cmp ebx, 14
    jne failed
    mov rdi, rsp
    xor eax, eax
    mov ecx, 512
    rep stosq
    mov edi, r12d
    mov rsi, rsp
    mov edx, 4096
    mov ebx, 9                       /* Exactly eight pages in the mount. */
1:  mov eax, 1
    syscall
    cmp rax, -28
    je full
    cmp eax, edx
    jne failed
    dec ebx
    jnz 1b
    jmp failed
full:
    cmp ebx, 1
    jne failed
.endif
ok:
    xor edi, edi
exit:
    mov eax, 60
    syscall
failed:
    mov edi, 1
    jmp exit
sleep:
    push 0
    push 2                           /* two seconds, including on local failure */
    mov rdi, rsp
    xor esi, esi
    mov eax, 35
    syscall
    jmp ok
write_four:
    lea rsi, [rip + message]
    mov edx, 4
    mov eax, 1
    syscall
    cmp eax, edx
    jne failed
    ret
message: .ascii "data"
scratch_file: .asciz "/scratch/fill"
scratch_slot: .asciz "/scratch/iA"
