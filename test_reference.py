import random, subprocess, json
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector
import numpy as np

def test_vectors():
    rng=random.Random(210)
    cases=[]
    expected=[]
    for n in range(1,6):
        for _ in range(12):
            qc=QuantumCircuit(n)
            ops=[]
            for j in range(24):
                g=rng.choice('H X Y Z S T RX RY RZ'.split()+(['CX','CZ','SWAP'] if n>1 else [])+(['CCX'] if n>2 else []))
                wires=rng.sample(range(n),min(3,n))
                op=dict(zip(['q','c','d'],wires),gate=g)
                args=[wires[0]]
                if g.startswith('R'):
                    op['t']=rng.uniform(-6,6)
                    args.insert(0,op['t'])
                if g in ('CX','CZ','SWAP','CCX'):
                    args.insert(0,wires[1])
                if g=='CCX':
                    args.insert(0,wires[2])
                getattr(qc,g.lower())(*args)
                ops.append(op)
            expected.append(Statevector.from_instruction(qc).data)
            cases.append(dict(n=n,ops=ops))
    data=json.loads(subprocess.check_output(['node','--import','tsx','reference.mjs'],input=json.dumps(cases).encode()))
    for result,reference in zip(data,expected):
        np.testing.assert_allclose([complex(*z) for z in result],reference,atol=1e-10,rtol=0)

def test_aer():
    from qiskit_aer import AerSimulator
    qc=QuantumCircuit(3)
    qc.h(0)
    qc.cx(0,1)
    qc.cx(0,2)
    qc.save_statevector()
    assert np.allclose(AerSimulator().run(qc).result().get_statevector().data,[2**-.5]+[0]*6+[2**-.5])

def test_channels():
    from qiskit_aer.noise import pauli_error, depolarizing_error, amplitude_damping_error
    from qiskit.quantum_info import DensityMatrix
    rng=random.Random(651)
    cases, refs=[],[]
    for n in range(1,6):
        qc=QuantumCircuit(n)
        ops=[]
        for q in range(n):
            for g in ['ry','rz']:
                t=rng.uniform(-6,6)
                getattr(qc,g)(t,q)
                ops.append(dict(gate=g.upper(),q=q,t=t))
            if q:
                qc.cx(q-1,q)
                ops.append(dict(gate='CX',c=q-1,q=q))
        rho=DensityMatrix.from_instruction(qc)
        for p in [0,.37,1]:
            for k,err in [('X',pauli_error([('I',1-p),('X',p)])), ('Z',pauli_error([('I',1-p),('Z',p)])), ('depolarizing',depolarizing_error(p,1)),('damping',amplitude_damping_error(p))]:
                q=rng.randrange(n)
                cases.append(dict(c=dict(n=n,ops=ops),q=q,k=k,p=p))
                refs.append(rho.evolve(err.to_quantumchannel(),qargs=[q]).data)
    results=json.loads(subprocess.check_output(['node','--import','tsx','noise-ref.mjs'],input=json.dumps(cases).encode()))
    assert len(results)==len(refs)
    for matrix,ref in zip(results,refs):
        np.testing.assert_allclose([[complex(*z) for z in row] for row in matrix],ref,atol=1e-10,rtol=0)
