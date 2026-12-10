package rsa;

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import javax.swing.border.LineBorder;
import javax.swing.border.TitledBorder;
import javax.swing.plaf.basic.BasicScrollBarUI;
import java.awt.*;
import java.awt.datatransfer.StringSelection;
import java.awt.event.MouseAdapter;
import java.awt.event.MouseEvent;
import java.math.BigInteger;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Random;

// Fenêtre de l'application RSA (thème clair)
public class InterfaceRSA extends JFrame {

    // Couleurs
    static final Color GRIS_FOND = new Color(236, 239, 243);
    static final Color BLANC     = Color.WHITE;
    static final Color TEXTE     = new Color(40, 48, 60);
    static final Color BLEU      = new Color(0, 120, 215);
    static final Color VERT      = new Color(0, 160, 90);
    static final Color ROSE      = new Color(215, 20, 110);
    static final Color ORANGE    = new Color(225, 135, 0);

    // Polices
    static final Font MONO      = new Font(Font.MONOSPACED, Font.PLAIN, 13);
    static final Font MONO_GRAS = new Font(Font.MONOSPACED, Font.BOLD, 13);

    // Caractères utilisés pour les animations
    static final String GLYPHES = "01ABCDEF0123456789#$%&*@<>{}[]/\\=+";

    private final Random alea = new Random();

    // Zones de texte
    private final JComboBox<Integer> tailleCle = new JComboBox<>(new Integer[]{512, 1024, 2048});
    private final JTextArea zoneE = zone(1), zoneN = zone(4), zoneD = zone(4);
    private final JTextArea zoneMessage = zone(6), zoneResultat = zone(6);
    private final JTextArea console = zone(5);

    private final BoutonNeon btnGenerer = new BoutonNeon("GÉNÉRER LES CLÉS", VERT);
    private Timer animResultat;

    public InterfaceRSA() {
        super("RSA :: Crypto Terminal");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        getContentPane().setBackground(GRIS_FOND);
        setLayout(new BorderLayout());

        add(new Bandeau(), BorderLayout.NORTH);      // titre animé
        add(construireCentre(), BorderLayout.CENTER); // clés + message
        add(construireConsole(), BorderLayout.SOUTH); // console

        setSize(1200, 800);
        setMinimumSize(new Dimension(950, 650));
        setLocationRelativeTo(null); // centre la fenêtre

        log("Système prêt.");
        genererCles(); // première paire de clés
    }

    // ---------- Construction de la fenêtre ----------

    private JPanel construireCentre() {
        JPanel centre = new JPanel(new GridLayout(1, 2, 18, 0)); // 2 colonnes
        centre.setBackground(GRIS_FOND);
        centre.setBorder(new EmptyBorder(14, 18, 8, 18));

        // Colonne de gauche : les clés
        JPanel gauche = colonne();

        JPanel ligneGen = new JPanel(new FlowLayout(FlowLayout.LEFT, 4, 4));
        ligneGen.setBackground(GRIS_FOND);
        ligneGen.setMaximumSize(new Dimension(Integer.MAX_VALUE, 70));
        ligneGen.setAlignmentX(Component.LEFT_ALIGNMENT);
        JLabel lbl = new JLabel("TAILLE >");
        lbl.setForeground(TEXTE);
        lbl.setFont(MONO_GRAS);
        tailleCle.setSelectedItem(1024);
        tailleCle.setFont(MONO_GRAS);
        tailleCle.setBackground(BLANC);
        tailleCle.setForeground(TEXTE);
        tailleCle.setFocusable(false);
        ligneGen.add(lbl);
        ligneGen.add(tailleCle);
        ligneGen.add(btnGenerer);
        btnGenerer.addActionListener(e -> genererCles());

        JComponent cadreE = cadre(zoneE, "e  ::  CLÉ PUBLIQUE → chiffrer", BLEU);
        cadreE.setMaximumSize(new Dimension(Integer.MAX_VALUE, 60));

        gauche.add(ligneGen);
        gauche.add(cadreE);
        gauche.add(cadre(zoneN, "n  ::  modulo (dans les deux clés)", VERT));
        gauche.add(cadre(zoneD, "d  ::  CLÉ PRIVÉE → déchiffrer", ROSE));

        // Colonne de droite : message, boutons, résultat
        JPanel droite = colonne();
        droite.add(cadre(zoneMessage, "ENTRÉE  ::  message ou texte chiffré", TEXTE));

        JPanel boutons = new JPanel(new GridLayout(1, 5, 4, 0)); // 5 boutons côte à côte
        boutons.setBackground(GRIS_FOND);
        boutons.setMaximumSize(new Dimension(Integer.MAX_VALUE, 62));
        boutons.setPreferredSize(new Dimension(500, 62));
        boutons.add(bouton("CHIFFRER", BLEU, this::chiffrer));
        boutons.add(bouton("DÉCHIFFRER", ROSE, this::dechiffrer));
        boutons.add(bouton("⇅ ÉCHANGER", VERT, this::echanger));
        boutons.add(bouton("COPIER", ORANGE, this::copier));
        boutons.add(bouton("EFFACER", ORANGE, this::effacer));
        droite.add(boutons);

        zoneResultat.setEditable(false);
        droite.add(cadre(zoneResultat, "SORTIE  ::  résultat", TEXTE));

        centre.add(gauche);
        centre.add(droite);
        return centre;
    }

    private JComponent construireConsole() {
        console.setEditable(false);
        console.setForeground(VERT);
        JPanel p = new JPanel(new BorderLayout());
        p.setBackground(GRIS_FOND);
        p.setBorder(new EmptyBorder(0, 18, 14, 18));
        p.add(cadre(console, "CONSOLE", TEXTE));
        return p;
    }

    // Crée un bouton et lui associe une action
    private BoutonNeon bouton(String texte, Color couleur, Runnable action) {
        BoutonNeon b = new BoutonNeon(texte, couleur);
        b.addActionListener(e -> action.run());
        return b;
    }

    // Crée une zone de texte blanche
    private static JTextArea zone(int lignes) {
        JTextArea z = new JTextArea(lignes, 30);
        z.setBackground(BLANC);
        z.setForeground(TEXTE);
        z.setCaretColor(BLEU);
        z.setSelectionColor(new Color(0, 120, 215, 60));
        z.setFont(MONO);
        z.setLineWrap(true); // retour à la ligne automatique
        z.setBorder(new EmptyBorder(6, 8, 6, 8));
        return z;
    }

    // Met une zone de texte dans un cadre avec un titre coloré
    private static JComponent cadre(JTextArea zone, String titre, Color couleur) {
        JScrollPane sp = new JScrollPane(zone);
        sp.setBackground(GRIS_FOND);
        sp.setBorder(BorderFactory.createTitledBorder(new LineBorder(couleur, 1, true), " " + titre + " ",
                TitledBorder.LEFT, TitledBorder.TOP, MONO_GRAS, couleur));
        sp.getVerticalScrollBar().setUI(new BarreFine(couleur));
        sp.getVerticalScrollBar().setPreferredSize(new Dimension(8, 0));
        sp.setHorizontalScrollBarPolicy(ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        return sp;
    }

    // Panneau qui empile ses éléments verticalement
    private static JPanel colonne() {
        JPanel p = new JPanel();
        p.setLayout(new BoxLayout(p, BoxLayout.Y_AXIS));
        p.setBackground(GRIS_FOND);
        return p;
    }

    // ---------- Actions des boutons ----------

    private void genererCles() {
        final int bits = (Integer) tailleCle.getSelectedItem();
        btnGenerer.setEnabled(false);
        log("Recherche de p et q (" + bits / 2 + " bits chacun)...");
        final long debut = System.currentTimeMillis();

        // Calcul en arrière-plan pour ne pas figer la fenêtre
        new SwingWorker<RSA, Void>() {
            @Override protected RSA doInBackground() { return RSA.genererCles(bits); }
            @Override protected void done() {
                try {
                    RSA cles = get();
                    afficherAnime(zoneE, cles.e.toString());
                    afficherAnime(zoneN, cles.n.toString());
                    afficherAnime(zoneD, cles.d.toString());
                    log("Clés " + bits + " bits prêtes en " + (System.currentTimeMillis() - debut) + " ms.");
                } catch (Exception ex) {
                    log("[ERREUR] " + ex.getMessage());
                }
                btnGenerer.setEnabled(true);
            }
        }.execute();
    }

    // Chiffre avec la clé publique (e, n)
    private void chiffrer() {
        try {
            BigInteger e = lireNombre(zoneE, "e");
            BigInteger n = lireNombre(zoneN, "n");
            String res = RSA.chiffrerTexte(zoneMessage.getText(), e, n);
            afficherAnime(zoneResultat, res);
            log("Message chiffré avec la clé publique.");
        } catch (Exception ex) {
            erreur(ex);
        }
    }

    // Déchiffre avec la clé privée (d, n)
    private void dechiffrer() {
        try {
            BigInteger d = lireNombre(zoneD, "d");
            BigInteger n = lireNombre(zoneN, "n");
            String res = RSA.dechiffrerTexte(zoneMessage.getText(), d, n);
            afficherAnime(zoneResultat, res);
            log("Message déchiffré avec la clé privée.");
        } catch (Exception ex) {
            erreur(ex);
        }
    }

    // Met la sortie dans l'entrée
    private void echanger() {
        if (animResultat != null && animResultat.isRunning()) return;
        zoneMessage.setText(zoneResultat.getText());
        zoneResultat.setText("");
        log("Sortie copiée dans l'entrée.");
    }

    // Copie le résultat dans le presse-papiers
    private void copier() {
        Toolkit.getDefaultToolkit().getSystemClipboard().setContents(new StringSelection(zoneResultat.getText()), null);
        log("Résultat copié.");
    }

    private void effacer() {
        zoneMessage.setText("");
        zoneResultat.setText("");
        log("Zones effacées.");
    }

    // Lit un grand nombre dans une zone de texte
    private BigInteger lireNombre(JTextArea zone, String nom) {
        String s = zone.getText().replaceAll("\\s", "");
        if (s.isEmpty()) throw new IllegalArgumentException("La valeur " + nom + " est vide.");
        try {
            return new BigInteger(s);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("La valeur " + nom + " n'est pas un nombre.");
        }
    }

    private void erreur(Exception ex) {
        Toolkit.getDefaultToolkit().beep();
        log("[ACCÈS REFUSÉ] " + ex.getMessage());
        zoneResultat.setText("");
    }

    // Écrit une ligne dans la console
    private void log(String msg) {
        String heure = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"));
        console.append("[" + heure + "] root@rsa:~$ " + msg + "\n");
        console.setCaretPosition(console.getDocument().getLength());
    }

    // Animation : des caractères au hasard se transforment petit à petit en vrai texte
    private void afficherAnime(final JTextArea zone, final String texte) {
        final int etapes = 22;
        final int[] k = {0};
        final Timer t = new Timer(25, null); // toutes les 25 ms
        t.addActionListener(ev -> {
            k[0]++;
            int revele = texte.length() * k[0] / etapes; // partie déjà affichée
            StringBuilder sb = new StringBuilder(texte.substring(0, revele));
            for (int i = revele; i < texte.length(); i++) {
                char c = texte.charAt(i);
                sb.append(Character.isWhitespace(c) ? c : GLYPHES.charAt(alea.nextInt(GLYPHES.length())));
            }
            zone.setText(sb.toString());
            if (k[0] >= etapes) {
                zone.setText(texte);
                t.stop();
            }
        });
        if (zone == zoneResultat) {
            if (animResultat != null) animResultat.stop();
            animResultat = t;
        }
        t.start();
    }

    // ---------- Composants dessinés à la main ----------

    // Bouton qui s'allume quand la souris passe dessus
    static class BoutonNeon extends JButton {
        private final Color couleur;
        private float survol = 0f;       // 0 = éteint, 1 = allumé
        private boolean dedans = false;  // souris sur le bouton ?
        private final Timer anim;

        BoutonNeon(String texte, Color couleur) {
            super(texte);
            this.couleur = couleur;
            setFont(new Font(Font.MONOSPACED, Font.BOLD, 14));
            setContentAreaFilled(false); // on dessine nous-mêmes
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setBorder(new EmptyBorder(16, 14, 16, 14));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));

            // Allumage / extinction en douceur
            anim = new Timer(15, e -> {
                float cible = dedans ? 1f : 0f;
                survol += (cible - survol) * 0.2f;
                if (Math.abs(cible - survol) < 0.01f) {
                    survol = cible;
                    ((Timer) e.getSource()).stop();
                }
                repaint();
            });
            addMouseListener(new MouseAdapter() {
                @Override public void mouseEntered(MouseEvent e) { dedans = true; anim.start(); }
                @Override public void mouseExited(MouseEvent e) { dedans = false; anim.start(); }
            });
        }

        @Override protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            Color c = isEnabled() ? couleur : Color.GRAY;
            int w = getWidth(), h = getHeight(), m = 7, arc = 10;

            // Halo lumineux
            for (int i = 6; i >= 1; i--) {
                int alpha = (int) ((5 + 25 * survol) * (7 - i) / 6f);
                g2.setColor(new Color(c.getRed(), c.getGreen(), c.getBlue(), alpha));
                g2.setStroke(new BasicStroke(i * 2f));
                g2.drawRoundRect(m, m, w - 2 * m - 1, h - 2 * m - 1, arc, arc);
            }
            // Fond : blanc, puis rempli de couleur au survol
            boolean presse = getModel().isPressed();
            g2.setColor(BLANC);
            g2.fillRoundRect(m, m, w - 2 * m, h - 2 * m, arc, arc);
            int alphaFond = presse ? 255 : (int) (235 * survol);
            g2.setColor(new Color(c.getRed(), c.getGreen(), c.getBlue(), alphaFond));
            g2.fillRoundRect(m, m, w - 2 * m, h - 2 * m, arc, arc);
            // Bordure
            g2.setColor(c);
            g2.setStroke(new BasicStroke(1.5f));
            g2.drawRoundRect(m, m, w - 2 * m - 1, h - 2 * m - 1, arc, arc);
            // Petits coins style écran
            g2.setStroke(new BasicStroke(2.5f));
            g2.drawLine(m - 3, m - 3, m + 8, m - 3);
            g2.drawLine(m - 3, m - 3, m - 3, m + 8);
            g2.drawLine(w - m + 2, h - m + 2, w - m - 9, h - m + 2);
            g2.drawLine(w - m + 2, h - m + 2, w - m + 2, h - m - 9);
            // Texte centré (devient blanc au survol)
            g2.setFont(getFont());
            FontMetrics fm = g2.getFontMetrics();
            String t = getText();
            int tx = (w - fm.stringWidth(t)) / 2;
            int ty = (h - fm.getHeight()) / 2 + fm.getAscent();
            g2.setColor(survol > 0.5f || presse ? BLANC : c);
            g2.drawString(t, tx, ty);
            g2.dispose();
        }
    }

    // Barre de défilement fine et colorée
    static class BarreFine extends BasicScrollBarUI {
        private final Color couleur;
        BarreFine(Color couleur) { this.couleur = couleur; }
        @Override protected void configureScrollBarColors() { trackColor = BLANC; }
        @Override protected JButton createDecreaseButton(int o) { return boutonVide(); }
        @Override protected JButton createIncreaseButton(int o) { return boutonVide(); }
        private JButton boutonVide() { // pas de flèches
            JButton b = new JButton();
            b.setPreferredSize(new Dimension(0, 0));
            return b;
        }
        @Override protected void paintThumb(Graphics g, JComponent c, Rectangle r) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setColor(new Color(couleur.getRed(), couleur.getGreen(), couleur.getBlue(), 120));
            g2.fillRoundRect(r.x + 1, r.y, r.width - 2, r.height, 6, 6);
            g2.dispose();
        }
    }

    // Bandeau du haut : pluie de caractères + titre
    static class Bandeau extends JPanel {
        private static final int TAILLE = 14;       // taille d'un caractère
        private final Random alea = new Random();
        private float[] gouttes = new float[0];     // position de chaque colonne
        private float[] vitesses = new float[0];    // vitesse de chaque colonne
        private boolean curseur = true;             // curseur "_" qui clignote
        private int tic = 0;

        Bandeau() {
            setPreferredSize(new Dimension(100, 120));
            setBackground(BLANC);
            // Toutes les 50 ms : on fait descendre les colonnes
            new Timer(50, e -> {
                for (int i = 0; i < gouttes.length; i++) {
                    gouttes[i] += vitesses[i];
                    if (gouttes[i] * TAILLE > getHeight() + 200 && alea.nextInt(10) == 0) {
                        gouttes[i] = -alea.nextInt(10); // on repart du haut
                        vitesses[i] = 0.3f + alea.nextFloat() * 0.7f;
                    }
                }
                if (++tic % 10 == 0) curseur = !curseur;
                repaint();
            }).start();
        }

        @Override protected void paintComponent(Graphics g) {
            super.paintComponent(g);
            Graphics2D g2 = (Graphics2D) g;
            g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            int w = getWidth(), h = getHeight();

            // Une colonne de caractères tous les 14 pixels
            int colonnes = w / TAILLE + 1;
            if (gouttes.length != colonnes) {
                gouttes = new float[colonnes];
                vitesses = new float[colonnes];
                for (int i = 0; i < colonnes; i++) {
                    gouttes[i] = alea.nextInt(h / TAILLE + 10) - 5;
                    vitesses[i] = 0.3f + alea.nextFloat() * 0.7f;
                }
            }

            // Pluie de caractères (bleu très clair)
            g2.setFont(new Font(Font.MONOSPACED, Font.BOLD, TAILLE));
            for (int i = 0; i < colonnes; i++) {
                int tete = (int) gouttes[i];
                for (int j = 0; j < 14; j++) {
                    int y = (tete - j) * TAILLE;
                    if (y < 0 || y > h + TAILLE) continue;
                    int alpha = Math.max(140 - j * 10, 10); // de plus en plus pâle
                    g2.setColor(new Color(0, 120, 215, alpha));
                    g2.drawString(String.valueOf(GLYPHES.charAt(alea.nextInt(GLYPHES.length()))), i * TAILLE, y);
                }
            }

            // Voile blanc pour que le titre se lise bien
            g2.setPaint(new GradientPaint(0, 0, new Color(255, 255, 255, 120), 0, h, new Color(236, 239, 243, 235)));
            g2.fillRect(0, 0, w, h);

            // Titre avec une légère lueur bleue
            String titre = "RSA://CRYPTO_TERMINAL" + (curseur ? "_" : " ");
            g2.setFont(new Font(Font.MONOSPACED, Font.BOLD, 40));
            FontMetrics fm = g2.getFontMetrics();
            int x = (w - fm.stringWidth(titre)) / 2;
            int y = 58;
            g2.setColor(new Color(0, 120, 215, 40));
            for (int r = 1; r <= 3; r++) {
                g2.drawString(titre, x - r, y);
                g2.drawString(titre, x + r, y);
                g2.drawString(titre, x, y - r);
                g2.drawString(titre, x, y + r);
            }
            g2.setColor(TEXTE);
            g2.drawString(titre, x, y);

            // Sous-titre
            String sous = "clé publique (e, n) → chiffrer   ·   clé privée (d, n) → déchiffrer";
            g2.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 13));
            fm = g2.getFontMetrics();
            g2.setColor(BLEU);
            g2.drawString(sous, (w - fm.stringWidth(sous)) / 2, 90);

            // Trait bleu en bas
            g2.setColor(BLEU);
            g2.fillRect(0, h - 2, w, 2);
        }
    }

    // ---------- Lancement ----------

    public static void main(String[] args) {
        System.setProperty("awt.useSystemAAFontSettings", "on");
        SwingUtilities.invokeLater(() -> new InterfaceRSA().setVisible(true));
    }
}
