/* Static synthetic operation. Open the one reviewed source via the guest
 * root, then produce one byte on each stream. Slot 3 is the first free fd
 * after the observation helper consumes release and closes its channel. */
.intel_syntax noprefix
.text
.global _start
_start:
    mov eax, 257
    mov edi, -100
    lea rsi, [rip + input]
    mov edx, 0xa0000                 /* O_CLOEXEC | O_NOFOLLOW */
    xor r10d, r10d
    syscall
    cmp eax, 3
    jne failed
    mov edi, eax
    mov eax, 3
    syscall
    test eax, eax
    jnz failed
    lea rsi, [rip + observation]
    mov edx, 1
    mov edi, 1
    mov eax, 1
    syscall
    cmp eax, 1
    jne failed
    inc rsi
    mov edi, 2
    mov eax, 1
    syscall
    cmp eax, 1
    jne failed
    xor edi, edi
    jmp finish
failed:
    mov edi, 71
finish:
    mov eax, 60
    syscall
input: .asciz "inputs/docs/sample.md"
observation: .ascii "oe"
