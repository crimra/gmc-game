// GAME GMC, prototype Lumumba (T27).
// Affichage de test : position locale, latitude/longitude approchées, images par seconde,
// et mention OpenStreetMap obligatoire (texte de 06_UI_UX/ATTRIBUTION_OSM.md, mention courte).
// Ce n'est pas l'interface du jeu (T26 reste à faire).

using UnityEngine;

namespace GMC.Prototype
{
    public class GmcHudPrototype : MonoBehaviour
    {
        public Transform joueur;
        public bool afficherInfos = true;

        // Repère local documenté dans 02_ENVIRONMENTS/01_LUMUMBA/GIS (statut APPROXIMATE).
        const double OrigineLat = -4.8011346;
        const double OrigineLon = 11.8399049;
        const double MetresParDegreLat = 110582.085;
        const double MetresParDegreLon = 110931.4615;

        const string MentionOsm = "Données cartographiques © les contributeurs d'OpenStreetMap (ODbL)";

        float fpsLisse;
        GUIStyle style;
        GUIStyle styleMention;

        void Update()
        {
            float fps = Time.unscaledDeltaTime > 0f ? 1f / Time.unscaledDeltaTime : 0f;
            fpsLisse = Mathf.Lerp(fpsLisse, fps, 0.1f);
        }

        void OnGUI()
        {
            float echelle = Mathf.Max(1f, Screen.height / 720f);
            if (style == null)
            {
                style = new GUIStyle(GUI.skin.label) { fontSize = 16 };
                style.normal.textColor = Color.white;
                styleMention = new GUIStyle(style) { fontSize = 13, alignment = TextAnchor.LowerRight };
            }

            Matrix4x4 ancienne = GUI.matrix;
            GUI.matrix = Matrix4x4.Scale(new Vector3(echelle, echelle, 1f));
            float largeur = Screen.width / echelle;
            float hauteur = Screen.height / echelle;

            if (afficherInfos)
            {
                string texte = "Prototype Lumumba : blockout OSM, hauteurs 6 m (APPROXIMATE)\n"
                             + "Personnage temporaire (pas la mascotte)\n"
                             + "Images/s : " + Mathf.RoundToInt(fpsLisse);
                if (joueur != null)
                {
                    Vector3 p = joueur.position;
                    double lat = OrigineLat + p.z / MetresParDegreLat;
                    double lon = OrigineLon + p.x / MetresParDegreLon;
                    texte += "\nx (est) " + p.x.ToString("F1") + " m, z (nord) " + p.z.ToString("F1") + " m"
                           + "\n≈ " + lat.ToString("F6") + ", " + lon.ToString("F6") + " (APPROXIMATE)";
                }
                GUI.Box(new Rect(8f, 8f, 470f, 112f), GUIContent.none);
                GUI.Label(new Rect(16f, 12f, 460f, 108f), texte, style);
            }

            GUI.Label(new Rect(8f, hauteur - 28f, largeur - 16f, 22f), MentionOsm, styleMention);

            GUI.matrix = ancienne;
        }
    }
}
