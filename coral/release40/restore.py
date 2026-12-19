import struct,zlib,base64,hashlib
from pathlib import Path
a=Path('CardCrate-Core-1.3.26.apk').read_bytes()
assert hashlib.sha256(a).hexdigest()=='166e5e6d0d8e3f4fcc411b9d7e7c3379b8ec8606fd453f9ed520f4e883fb7b2e'
delta=zlib.decompress(base64.b64decode(b''.join(f.read_bytes() for f in sorted(Path('.').glob('part[0-9][0-9]')))))
out=bytearray()
p=0
while p<len(delta):
 n,s,l=struct.unpack_from('<III',delta,p);p+=12
 out.extend(delta[p:p+n]);p+=n
 out.extend(a[s:s+l])
assert hashlib.sha256(out).hexdigest()=='525443db378d366e3644a86e9c5e3c7d5c5554b1ab9d0801bf7ccc460a2e5a8d'
Path('CardCrate-Core-1.3.40.apk').write_bytes(out)
