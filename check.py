def N2(a, m, z):
    return (1 - a * z) * (1 + m * (1 - a) * z - a * m * z * (1 - a * z))

def D2(a, m, z):
    alpha = 1 + m * (1 - a) * z
    beta =  alpha + (m * m) * ((1 - a)*z) * (1 - a * z)
    return  alpha * beta

def X(a, m, z):
    return m * z - m + 1

def A2(a, m, z):
    return a * (1 - 2*a) * m * m * z * z - (m + 1) * ((1 - 2 * a) * m * z + 1)

def check(a, m, z):
    return X(a,m,z)*A2(a,m,z) - (m*m *N2(a,m,z) - D2(a,m,z))

def check2(a, m, z):
    return A2(a,m,z) - (m*m *N2(a,m,z) - D2(a,m,z)) / X(a,m,z)

def p(a, m, z):
    v = N2(a,m,z);
    print(f"gl_FragColor = check({a:.1f},vec2({m:.1f}, 0.0), vec2({z.real}, {z.imag}), vec2({v.real}, {v.imag}));")
