import gzip,struct,json,os,numpy as np
A=os.environ.get('RESSOURCES3D',os.path.join(os.path.dirname(os.path.abspath(__file__)),'ressources'))+'/'   # voir preparer.sh
T={'Uint32Array':np.uint32,'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Int16Array':np.int16,'Int8Array':np.int8,'Int32Array':np.int32}
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
