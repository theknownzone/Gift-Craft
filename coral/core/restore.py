import struct,zlib,base64,hashlib
from pathlib import Path
a=Path('../Crate-Mint-1.3.25.apk').read_bytes()
assert hashlib.sha256(a).hexdigest()=='73f1f6a7431ffb48abc7b656c841ef9f5894fde9cc9b76bc31b385ce2cbbcf0e'
delta=zlib.decompress(base64.b64decode(Path('release.delta').read_bytes()))
out=bytearray()
p=0
while p<len(delta):
 n,s,l=struct.unpack_from('<III',delta,p);p+=12
 out.extend(delta[p:p+n]);p+=n
 out.extend(a[s:s+l])
assert hashlib.sha256(out).hexdigest()=='166e5e6d0d8e3f4fcc411b9d7e7c3379b8ec8606fd453f9ed520f4e883fb7b2e'
Path('CardCrate-Core-1.3.26.apk').write_bytes(out)
