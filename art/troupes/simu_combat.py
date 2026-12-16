import random, statistics as st
ALLIES = {"Milice": (6, 10, 1.0), "Soldats": (10, 14, 1.4), "Chevaliers": (15, 20, 2.0)}
EFF = {1: 4, 2: 6, 3: 9, 4: 12, 5: 18}
FAM = {"Morts-vivants": (10, 0.8), "Bêtes": (9, 1.6), "Brigands": (11, 1.1), "Engeance": (20, 2.2)}
DT = 0.1
def combat(a, e, rng, def_bonus=1.0, ymult=1.0):
    na, pva, da = a; ne, pve, de = e
    A = na * pva; E = ne * pve * ymult
    t = 0
    la, le = rng.uniform(.75, 1.25), rng.uniform(.75, 1.25)   # sort du combat, tiré une fois
    while A > 0 and E > 0 and t < 60:
        # chance : ±25 % par jour, 10 % de coup heureux ×2
        ca = la * rng.uniform(.85, 1.15) * (2 if rng.random() < .1 * DT else 1)
        ce = le * rng.uniform(.85, 1.15) * (2 if rng.random() < .1 * DT else 1)
        va = -(-A // pva); ve = -(-E // (pve * ymult))     # membres encore debout
        E -= va * da * ca * DT
        A -= ve * de * ymult * ce * DT * def_bonus
        t += DT
    return t, A > 0, max(A, 0) / (na * pva)
rng = random.Random(1)
for fam, (pv, d) in FAM.items():
    print("##", fam)
    for an, a in ALLIES.items():
        row = []
        for f in range(1, 6):
            rs = [combat(a, (EFF[f], pv, d), rng) for _ in range(800)]
            dur = st.median(r[0] for r in rs); win = sum(r[1] for r in rs) / len(rs)
            rest = st.median(r[2] for r in rs if r[1]) if win > 0 else 0
            row.append(f"{dur:.0f} j · {win*100:.0f} % · {rest*100:.0f} %")
        print(an, " | ".join(row))
