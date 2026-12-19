// GAME GMC, prototype Lumumba (T27).
// Personnage TEMPORAIRE (capsule) : ce n'est pas la mascotte GMC.
// Taille et vitesses : valeurs ARTISTIC à ajuster pendant les tests de lisibilité.

using UnityEngine;

namespace GMC.Prototype
{
    [RequireComponent(typeof(CharacterController))]
    public class GmcJoueur : MonoBehaviour
    {
        [Header("Déplacement (ARTISTIC)")]
        public float vitesseMarche = 4f;
        public float vitesseCourse = 7f;
        public float gravite = -20f;
        public float vitesseRotation = 12f;

        [Header("Références")]
        [Tooltip("Caméra qui donne la direction « avant ». Si vide : caméra principale.")]
        public Transform cameraRef;

        [Header("Apparition")]
        [Tooltip("Point de départ en mètres dans le repère local (x = est, z = nord). Par défaut : milieu de la route principale la plus proche du centre de la gare (trouvé par 09_TOOLS/BLENDER/apercu_camera_prototype.py). Le centre de la gare (29, -20) tombe dans le bâtiment.")]
        public Vector2 apparitionXZ = new Vector2(52.7f, 3.8f);
        [Tooltip("Distance maximale de recherche d'une place libre autour du point de départ.")]
        public float rayonRecherche = 150f;
        [Tooltip("En dessous de cette hauteur, le personnage est replacé au départ.")]
        public float hauteurChute = -20f;

        CharacterController cc;
        float vitesseVerticale;
        Vector3 pointDepart;

        void Awake()
        {
            cc = GetComponent<CharacterController>();
        }

        void Start()
        {
            if (cameraRef == null && Camera.main != null) cameraRef = Camera.main.transform;
            pointDepart = ChercherPlaceLibre();
            Placer(pointDepart);
        }

        void Placer(Vector3 p)
        {
            cc.enabled = false;
            transform.position = p;
            cc.enabled = true;
            vitesseVerticale = 0f;
        }

        // Les bâtiments ont une collision : le centre de la gare peut tomber dans une empreinte.
        // On cherche en spirale le point libre le plus proche.
        Vector3 ChercherPlaceLibre()
        {
            float r = cc.radius;
            float h = Mathf.Max(cc.height, 2f * r);
            Vector3 centre = new Vector3(apparitionXZ.x, 0f, apparitionXZ.y);
            bool ancienEtat = cc.enabled;
            cc.enabled = false;
            try
            {
                for (float d = 0f; d <= rayonRecherche; d += 2f)
                {
                    int pas = d < 0.5f ? 1 : Mathf.CeilToInt(2f * Mathf.PI * d / 2f);
                    for (int i = 0; i < pas; i++)
                    {
                        float a = i * 2f * Mathf.PI / pas;
                        Vector3 p = centre + new Vector3(Mathf.Cos(a) * d, 0f, Mathf.Sin(a) * d);
                        Vector3 bas = p + Vector3.up * (r + 0.05f);
                        Vector3 haut = p + Vector3.up * (h - r + 0.05f);
                        if (!Physics.CheckCapsule(bas, haut, r * 1.1f, ~0, QueryTriggerInteraction.Ignore))
                            return p + Vector3.up * 0.1f;
                    }
                }
            }
            finally
            {
                cc.enabled = ancienEtat;
            }
            Debug.LogWarning("[GMC] Aucune place libre trouvée autour du point de départ : apparition au point demandé.");
            return centre + Vector3.up * 0.1f;
        }

        void Update()
        {
            Vector2 entree = GmcControles.Deplacement;
            Vector3 direction = Vector3.zero;
            if (entree.sqrMagnitude > 0.0001f)
            {
                Vector3 avant = Vector3.forward;
                Vector3 droite = Vector3.right;
                if (cameraRef != null)
                {
                    avant = Vector3.ProjectOnPlane(cameraRef.forward, Vector3.up);
                    if (avant.sqrMagnitude < 0.0001f) avant = Vector3.ProjectOnPlane(cameraRef.up, Vector3.up);
                    avant.Normalize();
                    droite = Vector3.Cross(Vector3.up, avant);
                }
                direction = avant * entree.y + droite * entree.x;
                if (direction.sqrMagnitude > 1f) direction.Normalize();

                Quaternion cible = Quaternion.LookRotation(direction, Vector3.up);
                transform.rotation = Quaternion.Slerp(transform.rotation, cible, vitesseRotation * Time.deltaTime);
            }

            float vitesse = GmcControles.Course ? vitesseCourse : vitesseMarche;

            if (cc.isGrounded && vitesseVerticale < 0f) vitesseVerticale = -2f;
            vitesseVerticale += gravite * Time.deltaTime;

            Vector3 mouvement = direction * vitesse + Vector3.up * vitesseVerticale;
            cc.Move(mouvement * Time.deltaTime);

            if (transform.position.y < hauteurChute) Placer(pointDepart);
        }
    }
}
