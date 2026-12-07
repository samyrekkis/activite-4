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

/**
 * Interface graphique RSA, thème « terminal de hacker ».
 * Lancer cette classe (clic droit > Run As > Java Application).
 */
public class InterfaceRSA extends JFrame {

    // ---------- Palette ----------
    static final Color FOND    = new Color(8, 12, 18);
    static final Color PANNEAU = new Color(14, 20, 28);
    static final Color VERT    = new Color(0, 255, 65);
    static final Color CYAN    = new Color(0, 229, 255);
    static final Color ROSE    = new Color(255, 0, 128);
    static final Color JAUNE   = new Color(255, 214, 0);
    static final Color TEXTE   = new Color(190, 255, 205);
    static final Font MONO      = new Font(Font.MONOSPACED, Font.PLAIN, 13);
    static final Font MONO_GRAS = new Font(Font.MONOSPACED, Font.BOLD, 13);
    static final String GLYPHES = "01ABCDEF0123456789#$%&*@<>{}[]/\\=+";

    private final Random alea = new Random();
    private final JComboBox<Integer> tailleCle = new JComboBox<>(new Integer[]{512, 1024, 2048});
    private final JTextArea zoneN = zone(4), zoneE = zone(1), zoneD = zone(4);
    private final JTextArea zoneMessage = zone(6), zoneResultat = zone(6);
    private final JTextArea console = zone(5);
    private final BoutonNeon btnGenerer = new BoutonNeon("GÉNÉRER LES CLÉS", VERT);
    private Timer animResultat;

    public InterfaceRSA() {
        super("RSA :: Crypto Terminal");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        getContentPane().setBackground(FOND);
        setLayout(new BorderLayout());

        add(new PluieMatrix(), BorderLayout.NORTH);
        add(construireCentre(), BorderLayout.CENTER);
        add(construireConsole(), BorderLayout.SOUTH);

        setSize(1200, 800);
        setMinimumSize(new Dimension(950, 650));
        setLocationRelativeTo(null);

        log("Système prêt. Générez une paire de clés pour commencer.");
        genererCles(); // une première paire au démarrage
    }

    // =====================================================================
    //  Construction de l'interface
    // =====================================================================

    private JPanel construireCentre() {
        JPanel centre = new JPanel(new GridLayout(1, 2, 18, 0));
        centre.setBackground(FOND);
        centre.setBorder(new EmptyBorder(14, 18, 8, 18));

        // ----- Colonne gauche : les clés -----
        JPanel gauche = colonne();
        JPanel ligneGen = ligne();
        JLabel lbl = new JLabel("TAILLE >");
        lbl.setForeground(VERT);
        lbl.setFont(MONO_GRAS);
        tailleCle.setSelectedItem(1024);
        tailleCle.setFont(MONO_GRAS);
        tailleCle.setBackground(PANNEAU);
        tailleCle.setForeground(VERT);
        tailleCle.setFocusable(false);
        ligneGen.add(lbl);
        ligneGen.add(tailleCle);
        ligneGen.add(new JLabel(" "));
        ligneGen.add(btnGenerer);
        btnGenerer.addActionListener(e -> genererCles());

        zoneE.setEditable(true);
        gauche.add(ligneGen);
        JComponent cadreE = cadre(zoneE, "e  ::  exposant public  [CLÉ PUBLIQUE → chiffrer]", CYAN);
        cadreE.setMaximumSize(new Dimension(Integer.MAX_VALUE, 60));
        gauche.add(cadreE);
        gauche.add(cadre(zoneN, "n  ::  modulo (partagé par les deux clés)", VERT));
        gauche.add(cadre(zoneD, "d  ::  exposant privé  [CLÉ PRIVÉE → déchiffrer]", ROSE));

        // ----- Colonne droite : message et résultat -----
        JPanel droite = colonne();
        droite.add(cadre(zoneMessage, "ENTRÉE  ::  message clair ou texte chiffré", VERT));

        JPanel boutons = new JPanel(new GridLayout(1, 5, 4, 0));
        boutons.setBackground(FOND);
        boutons.setMaximumSize(new Dimension(Integer.MAX_VALUE, 62));
        boutons.setPreferredSize(new Dimension(500, 62));
        BoutonNeon btnChiffrer = new BoutonNeon("CHIFFRER", CYAN);
        BoutonNeon btnDechiffrer = new BoutonNeon("DÉCHIFFRER", ROSE);
        BoutonNeon btnEchanger = new BoutonNeon("⇅ ÉCHANGER", VERT);
        BoutonNeon btnCopier = new BoutonNeon("COPIER", JAUNE);
        BoutonNeon btnEffacer = new BoutonNeon("EFFACER", JAUNE);
        btnChiffrer.addActionListener(e -> chiffrer());
        btnDechiffrer.addActionListener(e -> dechiffrer());
        btnEchanger.addActionListener(e -> echanger());
        btnCopier.addActionListener(e -> copier());
        btnEffacer.addActionListener(e -> effacer());
        boutons.add(btnChiffrer);
        boutons.add(btnDechiffrer);
        boutons.add(btnEchanger);
        boutons.add(btnCopier);
        boutons.add(btnEffacer);
        droite.add(boutons);

        zoneResultat.setEditable(false);
        droite.add(cadre(zoneResultat, "SORTIE  ::  résultat", VERT));

        centre.add(gauche);
        centre.add(droite);
        return centre;
    }

    private JComponent construireConsole() {
        console.setEditable(false);
        console.setForeground(VERT);
        JComponent c = cadre(console, "CONSOLE", VERT);
        JPanel p = new JPanel(new BorderLayout());
        p.setBackground(FOND);
        p.setBorder(new EmptyBorder(0, 18, 14, 18));
        p.add(c);
        return p;
    }

    private static JTextArea zone(int lignes) {
        JTextArea z = new JTextArea(lignes, 30);
        z.setBackground(PANNEAU);
        z.setForeground(TEXTE);
        z.setCaretColor(VERT);
        z.setSelectionColor(new Color(0, 255, 65, 90));
        z.setSelectedTextColor(Color.WHITE);
        z.setFont(MONO);
        z.setLineWrap(true);
        z.setBorder(new EmptyBorder(6, 8, 6, 8));
        return z;
    }

    private static JComponent cadre(JTextArea zone, String titre, Color couleur) {
        JScrollPane sp = new JScrollPane(zone);
        sp.getViewport().setBackground(PANNEAU);
        sp.setBackground(FOND);
        sp.setBorder(BorderFactory.createTitledBorder(new LineBorder(couleur, 1), " " + titre + " ",
                TitledBorder.LEFT, TitledBorder.TOP, MONO_GRAS, couleur));
        sp.getVerticalScrollBar().setUI(new BarreNeon(couleur));
        sp.getVerticalScrollBar().setPreferredSize(new Dimension(8, 0));
        sp.getVerticalScrollBar().setBackground(PANNEAU);
        sp.setHorizontalScrollBarPolicy(ScrollPaneConstants.HORIZONTAL_SCROLLBAR_NEVER);
        return sp;
    }

    private static JPanel colonne() {
        JPanel p = new JPanel();
        p.setLayout(new BoxLayout(p, BoxLayout.Y_AXIS));
        p.setBackground(FOND);
        return p;
    }

    private static JPanel ligne() {
        JPanel p = new JPanel(new FlowLayout(FlowLayout.LEFT, 4, 4));
        p.setBackground(FOND);
        p.setMaximumSize(new Dimension(Integer.MAX_VALUE, 70));
        p.setAlignmentX(Component.LEFT_ALIGNMENT);
        return p;
    }

    // =====================================================================
    //  Actions des boutons
    // =====================================================================

    private void genererCles() {
        final int bits = (Integer) tailleCle.getSelectedItem();
        btnGenerer.setEnabled(false);
        log("Recherche de deux nombres premiers p et q (" + bits / 2 + " bits chacun)...");
        final long debut = System.currentTimeMillis();

        new SwingWorker<RSA, Void>() {
            @Override protected RSA doInBackground() { return RSA.genererCles(bits); }
            @Override protected void done() {
                try {
                    RSA cles = get();
                    afficherAnime(zoneE, cles.e.toString());
                    afficherAnime(zoneN, cles.n.toString());
                    afficherAnime(zoneD, cles.d.toString());
                    log("Clés " + bits + " bits générées en " + (System.currentTimeMillis() - debut)
                            + " ms.  Publique = (e, n)   Privée = (d, n)");
                } catch (Exception ex) {
                    log("[ERREUR] " + ex.getMessage());
                }
                btnGenerer.setEnabled(true);
            }
        }.execute();
    }

    private void chiffrer() {
        try {
            BigInteger e = lireNombre(zoneE, "e");
            BigInteger n = lireNombre(zoneN, "n");
            String res = RSA.chiffrerTexte(zoneMessage.getText(), e, n);
            afficherAnime(zoneResultat, res);
            log("Message chiffré avec la CLÉ PUBLIQUE (e, n) : " + res.split(" ").length + " bloc(s).");
        } catch (Exception ex) {
            erreur(ex);
        }
    }

    private void dechiffrer() {
        try {
            BigInteger d = lireNombre(zoneD, "d");
            BigInteger n = lireNombre(zoneN, "n");
            String res = RSA.dechiffrerTexte(zoneMessage.getText(), d, n);
            afficherAnime(zoneResultat, res);
            log("Message déchiffré avec la CLÉ PRIVÉE (d, n). Accès autorisé.");
        } catch (Exception ex) {
            erreur(ex);
        }
    }

    private void echanger() {
        if (animResultat != null && animResultat.isRunning()) return;
        zoneMessage.setText(zoneResultat.getText());
        zoneResultat.setText("");
        log("Sortie copiée dans l'entrée.");
    }

    private void copier() {
        Toolkit.getDefaultToolkit().getSystemClipboard().setContents(new StringSelection(zoneResultat.getText()), null);
        log("Résultat copié dans le presse-papiers.");
    }

    private void effacer() {
        zoneMessage.setText("");
        zoneResultat.setText("");
        log("Zones effacées.");
    }

    private BigInteger lireNombre(JTextArea zone, String nom) {
        String s = zone.getText().replaceAll("\\s", "");
        if (s.isEmpty()) throw new IllegalArgumentException("La valeur " + nom + " est vide.");
        try {
            return new BigInteger(s);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("La valeur " + nom + " n'est pas un nombre valide.");
        }
    }

    private void erreur(Exception ex) {
        Toolkit.getDefaultToolkit().beep();
        log("[ACCÈS REFUSÉ] " + ex.getMessage());
        zoneResultat.setText("");
    }

    private void log(String msg) {
        String heure = LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"));
        console.append("[" + heure + "] root@rsa:~$ " + msg + "\n");
        console.setCaretPosition(console.getDocument().getLength());
    }

    /** Effet « décodage » : le texte apparaît en remplaçant des caractères aléatoires. */
    private void afficherAnime(final JTextArea zone, final String texte) {
        final int etapes = 22;
        final int[] k = {0};
        final Timer t = new Timer(25, null);
        t.addActionListener(ev -> {
            k[0]++;
            int revele = texte.length() * k[0] / etapes;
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

    // =====================================================================
    //  Composants personnalisés
    // =====================================================================

    /** Bouton néon avec halo lumineux qui s'allume au survol. */
    static class BoutonNeon extends JButton {
        private final Color couleur;
        private float survol = 0f;
        private boolean dedans = false;
        private final Timer anim;

        BoutonNeon(String texte, Color couleur) {
            super(texte);
            this.couleur = couleur;
            setFont(new Font(Font.MONOSPACED, Font.BOLD, 14));
            setContentAreaFilled(false);
            setFocusPainted(false);
            setBorderPainted(false);
            setOpaque(false);
            setBorder(new EmptyBorder(16, 14, 16, 14));
            setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));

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
            int w = getWidth(), h = getHeight(), m = 7, arc = 8;

            // Halo (plusieurs contours de plus en plus transparents)
            for (int i = 6; i >= 1; i--) {
                int alpha = (int) ((8 + 30 * survol) * (7 - i) / 6f);
                g2.setColor(new Color(c.getRed(), c.getGreen(), c.getBlue(), alpha));
                g2.setStroke(new BasicStroke(i * 2f));
                g2.drawRoundRect(m, m, w - 2 * m - 1, h - 2 * m - 1, arc, arc);
            }
            // Fond
            boolean presse = getModel().isPressed();
            int fond = presse ? 255 : (int) (25 + 200 * survol);
            g2.setColor(new Color(c.getRed(), c.getGreen(), c.getBlue(), fond));
            g2.fillRoundRect(m, m, w - 2 * m, h - 2 * m, arc, arc);
            // Bordure
            g2.setColor(c);
            g2.setStroke(new BasicStroke(1.5f));
            g2.drawRoundRect(m, m, w - 2 * m - 1, h - 2 * m - 1, arc, arc);
            // Petits coins « HUD »
            g2.setStroke(new BasicStroke(2.5f));
            g2.drawLine(m - 3, m - 3, m + 8, m - 3);
            g2.drawLine(m - 3, m - 3, m - 3, m + 8);
            g2.drawLine(w - m + 2, h - m + 2, w - m - 9, h - m + 2);
            g2.drawLine(w - m + 2, h - m + 2, w - m + 2, h - m - 9);
            // Texte (s'inverse au survol)
            g2.setFont(getFont());
            FontMetrics fm = g2.getFontMetrics();
            String t = getText();
            int tx = (w - fm.stringWidth(t)) / 2;
            int ty = (h - fm.getHeight()) / 2 + fm.getAscent();
            g2.setColor(survol > 0.5f || presse ? FOND : c);
            g2.drawString(t, tx, ty);
            g2.dispose();
        }
    }

    /** Barre de défilement fine et colorée. */
    static class BarreNeon extends BasicScrollBarUI {
        private final Color couleur;
        BarreNeon(Color couleur) { this.couleur = couleur; }
        @Override protected void configureScrollBarColors() { trackColor = PANNEAU; }
        @Override protected JButton createDecreaseButton(int o) { return boutonVide(); }
        @Override protected JButton createIncreaseButton(int o) { return boutonVide(); }
        private JButton boutonVide() {
            JButton b = new JButton();
            b.setPreferredSize(new Dimension(0, 0));
            return b;
        }
        @Override protected void paintThumb(Graphics g, JComponent c, Rectangle r) {
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setColor(new Color(couleur.getRed(), couleur.getGreen(), couleur.getBlue(), 150));
            g2.fillRoundRect(r.x + 1, r.y, r.width - 2, r.height, 6, 6);
            g2.dispose();
        }
    }

    /** Bandeau animé façon « pluie de code » avec le titre. */
    static class PluieMatrix extends JPanel {
        private static final int TAILLE = 14;
        private final Random alea = new Random();
        private float[] gouttes = new float[0];
        private float[] vitesses = new float[0];
        private boolean curseur = true;
        private int tic = 0;

        PluieMatrix() {
            setPreferredSize(new Dimension(100, 120));
            setBackground(Color.BLACK);
            new Timer(50, e -> {
                for (int i = 0; i < gouttes.length; i++) {
                    gouttes[i] += vitesses[i];
                    if (gouttes[i] * TAILLE > getHeight() + 200 && alea.nextInt(10) == 0) {
                        gouttes[i] = -alea.nextInt(10);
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
            int colonnes = w / TAILLE + 1;
            if (gouttes.length != colonnes) {
                gouttes = new float[colonnes];
                vitesses = new float[colonnes];
                for (int i = 0; i < colonnes; i++) {
                    gouttes[i] = alea.nextInt(h / TAILLE + 10) - 5;
                    vitesses[i] = 0.3f + alea.nextFloat() * 0.7f;
                }
            }

            // Pluie de caractères
            g2.setFont(new Font(Font.MONOSPACED, Font.BOLD, TAILLE));
            for (int i = 0; i < colonnes; i++) {
                int tete = (int) gouttes[i];
                for (int j = 0; j < 14; j++) {
                    int y = (tete - j) * TAILLE;
                    if (y < 0 || y > h + TAILLE) continue;
                    int alpha = j == 0 ? 255 : 160 - j * 11;
                    g2.setColor(j == 0 ? new Color(200, 255, 210) : new Color(0, 255, 65, Math.max(alpha, 10)));
                    g2.drawString(String.valueOf(GLYPHES.charAt(alea.nextInt(GLYPHES.length()))), i * TAILLE, y);
                }
            }

            // Voile sombre pour faire ressortir le titre
            g2.setPaint(new GradientPaint(0, 0, new Color(0, 0, 0, 110), 0, h, new Color(8, 12, 18, 235)));
            g2.fillRect(0, 0, w, h);

            // Titre avec effet de lueur
            String titre = "RSA://CRYPTO_TERMINAL" + (curseur ? "_" : " ");
            g2.setFont(new Font(Font.MONOSPACED, Font.BOLD, 40));
            FontMetrics fm = g2.getFontMetrics();
            int x = (w - fm.stringWidth(titre)) / 2;
            int y = 58;
            for (int r = 4; r >= 1; r--) {
                g2.setColor(new Color(0, 255, 65, 35));
                g2.drawString(titre, x - r, y);
                g2.drawString(titre, x + r, y);
                g2.drawString(titre, x, y - r);
                g2.drawString(titre, x, y + r);
            }
            g2.setColor(VERT);
            g2.drawString(titre, x, y);

            String sous = "chiffrement asymétrique  ·  clé publique (e, n) → chiffrer  ·  clé privée (d, n) → déchiffrer";
            g2.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 13));
            fm = g2.getFontMetrics();
            g2.setColor(CYAN);
            g2.drawString(sous, (w - fm.stringWidth(sous)) / 2, 90);

            // Ligne néon en bas du bandeau
            g2.setColor(VERT);
            g2.fillRect(0, h - 2, w, 2);
        }
    }

    // =====================================================================

    public static void main(String[] args) {
        System.setProperty("awt.useSystemAAFontSettings", "on");
        UIManager.put("ComboBox.selectionBackground", VERT);
        UIManager.put("ComboBox.selectionForeground", FOND);
        UIManager.put("ComboBox.background", PANNEAU);
        UIManager.put("ComboBox.foreground", VERT);
        SwingUtilities.invokeLater(() -> new InterfaceRSA().setVisible(true));
    }
}
