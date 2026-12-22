"""Install the ephemeral test CA only in a new disposable Firefox NSS profile."""
import ctypes as c
import os
from pathlib import Path
import ssl
import sys

binary, profile, ca = map(Path, sys.argv[1:])
root = (Path.cwd() / '.ignite').resolve()
if not all(p.resolve().is_relative_to(root) for p in (profile, ca)):
    raise ValueError('Only isolated test profiles are supported')
profile.mkdir()
if os.name == 'nt':
    directory = os.add_dll_directory(str(binary.parent))
nss = c.CDLL(str(binary.parent / ('nss3.dll' if os.name == 'nt' else 'libnss3.so')))
ptr = c.c_void_p
integer = c.c_int
string = c.c_char_p


class Item(c.Structure):
    _fields_ = [('type', integer), ('data', string), ('size', c.c_uint)]


def call(name, result, args, *values):
    fn = getattr(nss, name)
    fn.restype = result
    fn.argtypes = args
    value = fn(*values)
    if (result == ptr and not value) or (result == integer and value):
        raise RuntimeError(name, nss.PORT_GetError())
    return value


der = ssl.PEM_cert_to_DER_cert(ca.read_text(encoding="ascii"))
call("NSS_InitReadWrite", integer, [string], b"sql:" + os.fsencode(profile))
db = call("CERT_GetDefaultCertDB", ptr, [])
item = Item(0, der, len(der))
cert = call("CERT_NewTempCertificate", ptr, [ptr, ptr, string, integer, integer],
            db, c.byref(item), None, 0, 1)
slot = call("PK11_GetInternalKeySlot", ptr, [])
call("PK11_InitPin", integer, [ptr, string, string], slot, None, b"")
call("PK11_ImportCert", integer, [ptr, ptr, c.c_ulong, string, integer],
     slot, cert, 0, b"Pocket QA only", 0)
trust = (c.c_uint * 3)()
call("CERT_DecodeTrustString", integer, [ptr, string], trust, b"C,,")
call("CERT_ChangeCertTrust", integer, [ptr, ptr, ptr], db, cert, trust)
call("CERT_DestroyCertificate", None, [ptr], cert)
call("PK11_FreeSlot", None, [ptr], slot)
call("NSS_Shutdown", integer, [])
