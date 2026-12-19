// GAME GMC, prototype Lumumba (T27).
// Caméra à la troisième personne qui suit le personnage et se rapproche
// quand un bâtiment passe entre elle et le personnage.
// Distance et angles : valeurs ARTISTIC à régler pour la lisibilité sur téléphone.

using UnityEngine;

namespace GMC.Prototype
{
    public class GmcCamera : MonoBehaviour
    {
        public Transform cible;

        [Header("Cadrage (ARTISTIC)")]
        public float distance = 9f;
        public float hauteurVisee = 1f;
        [Tooltip("Cap initial en degrés : 0 = regard vers le nord (z+).")]
        public float cap = 0f;
        public float inclinaison = 35f;
        public float inclinaisonMin = 10f;
        public float inclinaisonMax = 70f;

        [Header("Contrôle")]
        [Tooltip("Degrés par pixel glissé.")]
        public float sensibilite = 0.15f;

        [Header("Obstacles")]
        public LayerMask obstacles = ~0;
        public float rayonCollision = 0.3f;

        void LateUpdate()
        {
            if (cible == null) return;

            Vector2 regard = GmcControles.Regard;
            cap += regard.x * sensibilite;
            inclinaison = Mathf.Clamp(inclinaison - regard.y * sensibilite, inclinaisonMin, inclinaisonMax);

            Quaternion rotation = Quaternion.Euler(inclinaison, cap, 0f);
            Vector3 pivot = cible.position + Vector3.up * hauteurVisee;
            Vector3 versCamera = rotation * Vector3.back;
            float d = distance;

            // Le collider du personnage contient le pivot : un SphereCast ignore ce qu'il chevauche au départ.
            if (Physics.SphereCast(pivot, rayonCollision, versCamera, out RaycastHit impact, distance, obstacles, QueryTriggerInteraction.Ignore))
                d = Mathf.Max(impact.distance - 0.1f, 0.5f);

            transform.SetPositionAndRotation(pivot + versCamera * d, rotation);
        }
    }
}
