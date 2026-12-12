"""Kernel witness for the original mounted operand in one Linux x64 scanner exec."""
import ctypes
import os
from pathlib import Path
import signal
import stat
import struct

from oci_fixture_supervision import check, libc, trace, GETEVENTMSG, EXITKILL

OPTIONS = EXITKILL | 1 | 2 | 4 | 8 | 16 | 128


def empty_directory(fd):
    with os.scandir(fd) as entries:
        return next(entries, None) is None


def dirents(data):
    names = []
    offset = 0
    while offset < len(data):
        check(len(data) - offset >= 24, "short_dirent")
        length, kind = struct.unpack_from("=HB", data, offset + 16)
        check(length >= 24 and length % 8 == 0 and offset + length <= len(data), "invalid_dirent")
        name, terminator, _ = data[offset+19:offset+length].partition(b"\0")
        check(terminator and kind == 4 and name in (b".", b".."), "unexpected_directory_entry")
        names.append(name)
        offset += length
    return names


class Consumption:
    def __init__(self, fd):
        self.fd = fd
        self.source = os.fstat(fd)
        self.directory = stat.S_ISDIR(self.source.st_mode)
        check(self.directory or stat.S_ISREG(self.source.st_mode), "operand_type")
        check(not self.directory or empty_directory(fd), "empty_inventory")
        self.mount = self.position(f"/proc/self/fdinfo/{fd}")[1]
        self.offset = 0
        self.tids = set()
        self.pending = {}
        self.names = set()
        self.eof = False
        self.consumed = 0
        self.events = 0

    @staticmethod
    def position(path):
        with Path(path).open() as stream:
            record = stream.read(4097)
        check(len(record) <= 4096, "fdinfo_limit")
        lines = record.splitlines()
        fields = dict(row.split(":\t", 1) for row in lines if ":\t" in row)
        return int(fields["pos"]), int(fields["mnt_id"])

    def complete(self):
        if self.pending or self.tids:
            return False
        if self.directory:
            return self.eof and self.names == {b".", b".."} and empty_directory(self.fd)
        return self.consumed == self.source.st_size and (self.eof or self.source.st_size == 0)

    def resume(self, tid, status):
        self.events += 1
        check(self.events <= 100000, "observation_limit")
        stop, event = os.WSTOPSIG(status), status >> 16
        check(event not in (1, 2, 4), "unexpected_scanner_exec")
        deliver = 0
        if event == 3:  # PTRACE_EVENT_CLONE
            child = ctypes.c_ulong()
            trace(GETEVENTMSG, tid, ctypes.byref(child))
            check(child.value > 1 and len(self.tids) < 32, "scanner_thread_limit")
            self.tids.add(child.value)
        elif event == 7 or stop == (signal.SIGTRAP | 0x80):
            info = ctypes.create_string_buffer(88)
            length = libc.ptrace(0x420e, tid, ctypes.c_void_p(len(info)), ctypes.byref(info))
            check(length >= 33 and struct.unpack_from("=I", info, 4)[0] == 0xc000003e, "trace_abi")
            if event == 7:
                check(info.raw[0] == 3 and length >= 80 and tid not in self.pending, "read_entry")
                number, fd, address, size = struct.unpack_from("=QQQQ", info, 24)
                if number == (217 if self.directory else 0) and fd <= 0x7fffffff:
                    link = f"/proc/{tid}/fd/{fd}"
                    try:
                        same = os.path.samestat(self.source, os.stat(link))
                    except FileNotFoundError:
                        same = False
                    if same:
                        check(not self.pending, "duplicate_read")
                        fdinfo = f"/proc/{tid}/fdinfo/{fd}"
                        check(self.position(fdinfo) == (self.offset, self.mount) and
                              (size == 8192 if self.directory else size > 0), "read_position")
                        self.pending[tid] = (link, fdinfo, address, size)
            else:
                check(info.raw[0] == 2 and tid in self.pending, "read_exit")
                link, fdinfo, address, size = self.pending.pop(tid)
                count = struct.unpack_from("=q", info, 24)[0]
                check((not self.eof or count == 0) and not info.raw[32] and 0 <= count <= size and os.path.samestat(self.source, os.stat(link)),
                      "read_identity")
                position, mount = self.position(fdinfo)
                check(mount == self.mount and (self.directory or position == self.offset + count),
                      "read_end_position")
                self.offset = position
                self.eof = count == 0
                if self.directory and count:
                    with open(f"/proc/{tid}/mem", "rb", buffering=0) as memory:
                        data = os.pread(memory.fileno(), count, address)
                    check(len(data) == count, "short_directory_buffer")
                    for name in dirents(data):
                        check(name not in self.names, "repeated_dirent")
                        self.names.add(name)
                elif not self.directory:
                    self.consumed += count
                    check(self.consumed <= self.source.st_size, "read_length")
        elif event != 128 and stop not in (signal.SIGSTOP, signal.SIGTRAP):
            deliver = stop
        trace(24 if tid in self.pending else 7, tid, deliver)

    def thread_exit(self, tid):
        check(tid not in self.pending, "unfinished_read")
        self.tids.discard(tid)
