// La longueur d'un vecteur. Math.hypot est sept fois plus lent dans les navigateurs et laisse un déchet à chaque appel : ici, des milliers d'appels par image.
export const hy2 = (a, b) => Math.sqrt(a * a + b * b), hy3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
