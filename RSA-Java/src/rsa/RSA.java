package rsa;

import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Scanner;

/**
 * Algorithme RSA (version pédagogique).
 *
 *  - Clé PUBLIQUE  (e, n) : sert à CHIFFRER   ->  c = m^e mod n
 *  - Clé PRIVÉE    (d, n) : sert à DÉCHIFFRER ->  m = c^d mod n
 *
 * Génération :
 *  1. choisir deux grands nombres premiers p et q
 *  2. n = p * q
 *  3. phi(n) = (p - 1) * (q - 1)
 *  4. e = 65537, premier avec phi(n)
 *  5. d = inverse de e modulo phi(n)   (e * d ≡ 1 mod phi(n))
 */
public class RSA {

    public static final BigInteger E_STANDARD = BigInteger.valueOf(65537);
    private static final SecureRandom ALEA = new SecureRandom();

    public final BigInteger n; // modulo (commun aux deux clés)
    public final BigInteger e; // exposant public
    public final BigInteger d; // exposant privé

    private RSA(BigInteger n, BigInteger e, BigInteger d) {
        this.n = n;
        this.e = e;
        this.d = d;
    }

    /** Génère une paire de clés de la taille demandée (512, 1024, 2048 bits...). */
    public static RSA genererCles(int bits) {
        BigInteger p, q, phi;
        do {
            p = BigInteger.probablePrime(bits / 2, ALEA);
            q = BigInteger.probablePrime(bits - bits / 2, ALEA);
            phi = p.subtract(BigInteger.ONE).multiply(q.subtract(BigInteger.ONE));
        } while (p.equals(q) || !phi.gcd(E_STANDARD).equals(BigInteger.ONE));

        BigInteger n = p.multiply(q);
        BigInteger d = E_STANDARD.modInverse(phi);
        return new RSA(n, E_STANDARD, d);
    }

    /** Nombre d'octets de message par bloc (le bloc doit rester plus petit que n). */
    private static int tailleBloc(BigInteger n) {
        int t = (n.bitLength() - 1) / 8 - 1;
        if (t < 1) throw new IllegalArgumentException("Le modulo n est trop petit.");
        return t;
    }

    /**
     * Chiffre un texte avec la clé PUBLIQUE (e, n).
     * Le texte est découpé en blocs ; chaque bloc chiffré est écrit en Base64,
     * séparé par un espace.
     */
    public static String chiffrerTexte(String texte, BigInteger e, BigInteger n) {
        if (texte == null || texte.isEmpty()) throw new IllegalArgumentException("Le message est vide.");
        byte[] octets = texte.getBytes(StandardCharsets.UTF_8);
        int t = tailleBloc(n);
        StringBuilder resultat = new StringBuilder();

        for (int i = 0; i < octets.length; i += t) {
            int longueur = Math.min(t, octets.length - i);
            // On ajoute un octet 0x01 devant pour garder les zéros de tête du bloc
            byte[] bloc = new byte[longueur + 1];
            bloc[0] = 1;
            System.arraycopy(octets, i, bloc, 1, longueur);

            BigInteger m = new BigInteger(1, bloc);
            BigInteger c = m.modPow(e, n);              // c = m^e mod n

            if (resultat.length() > 0) resultat.append(' ');
            resultat.append(Base64.getEncoder().encodeToString(c.toByteArray()));
        }
        return resultat.toString();
    }

    /** Déchiffre un texte avec la clé PRIVÉE (d, n). */
    public static String dechiffrerTexte(String chiffre, BigInteger d, BigInteger n) {
        if (chiffre == null || chiffre.trim().isEmpty()) throw new IllegalArgumentException("Le texte chiffré est vide.");
        ByteArrayOutputStream sortie = new ByteArrayOutputStream();

        for (String morceau : chiffre.trim().split("\\s+")) {
            BigInteger c;
            try {
                c = new BigInteger(1, Base64.getDecoder().decode(morceau));
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Le texte chiffré n'est pas valide (Base64 attendu).");
            }
            if (c.compareTo(n) >= 0) throw new IllegalArgumentException("Bloc chiffré plus grand que n : mauvaise clé.");

            BigInteger m = c.modPow(d, n);              // m = c^d mod n
            byte[] bloc = m.toByteArray();
            if (bloc.length < 1 || bloc[0] != 1)
                throw new IllegalArgumentException("Clé privée incorrecte ou message corrompu.");
            sortie.write(bloc, 1, bloc.length - 1);
        }
        return new String(sortie.toByteArray(), StandardCharsets.UTF_8);
    }

    /** Petit programme en console pour tester RSA sans interface. */
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.println("=== RSA en console ===");
        System.out.print("Taille de la clé (512 / 1024 / 2048) : ");
        int bits = 1024;
        String ligne = sc.nextLine().trim();
        if (!ligne.isEmpty()) bits = Integer.parseInt(ligne);

        RSA cles = genererCles(bits);
        System.out.println("\nClé publique  (e, n) :");
        System.out.println("  e = " + cles.e);
        System.out.println("  n = " + cles.n);
        System.out.println("Clé privée   (d, n) :");
        System.out.println("  d = " + cles.d);

        System.out.print("\nMessage à chiffrer : ");
        String message = sc.nextLine();

        String chiffre = chiffrerTexte(message, cles.e, cles.n);
        System.out.println("\nMessage chiffré (avec la clé publique) :\n" + chiffre);

        String dechiffre = dechiffrerTexte(chiffre, cles.d, cles.n);
        System.out.println("\nMessage déchiffré (avec la clé privée) :\n" + dechiffre);
        sc.close();
    }
}
