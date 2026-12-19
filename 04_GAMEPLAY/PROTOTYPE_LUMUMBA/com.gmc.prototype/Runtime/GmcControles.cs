// GAME GMC, prototype Lumumba (T27).
// Contrôles unifiés : tactile (joystick virtuel à gauche, glisser à droite pour tourner la caméra)
// et clavier/souris pour tester dans l'éditeur (ZQSD ou WASD ou flèches, Maj pour courir,
// clic droit maintenu pour tourner la caméra).
// Fonctionne avec le nouveau Input System (Unity 6 par défaut) ou l'ancien Input Manager.

using System.Collections.Generic;
using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.Controls;
#endif

namespace GMC.Prototype
{
    [DefaultExecutionOrder(-100)]
    public class GmcControles : MonoBehaviour
    {
        /// <summary>Déplacement demandé, longueur 0 à 1 (x = droite, y = avant).</summary>
        public static Vector2 Deplacement { get; private set; }
        /// <summary>Rotation caméra demandée ce frame, en pixels d'écran.</summary>
        public static Vector2 Regard { get; private set; }
        /// <summary>Vrai si le joueur court.</summary>
        public static bool Course { get; private set; }

        [Tooltip("Rayon du joystick en fraction de la hauteur d'écran.")]
        public float rayonJoystick = 0.12f;
        [Tooltip("Au-delà de cette inclinaison du joystick, le personnage court.")]
        public float seuilCourse = 0.9f;
        [Tooltip("Images par seconde visées sur mobile.")]
        public int imagesParSeconde = 60;

        struct Toucher { public int id; public Vector2 pos; }

        readonly List<Toucher> touchers = new List<Toucher>();
        int doigtJoystick = -1;
        Vector2 origineJoystick;
        Vector2 positionJoystick;
        int doigtRegard = -1;
        Vector2 dernierePosRegard;
#if !ENABLE_INPUT_SYSTEM && ENABLE_LEGACY_INPUT_MANAGER
        Vector2 derniereSouris;
        bool sourisInitialisee;
#endif

        void Awake()
        {
            Application.targetFrameRate = imagesParSeconde;
        }

        void OnDisable()
        {
            Deplacement = Vector2.zero;
            Regard = Vector2.zero;
            Course = false;
        }

        void Update()
        {
            LireTouchers(touchers);

            Vector2 deplacement = Vector2.zero;
            Vector2 regard = Vector2.zero;
            bool course = false;

            // Libérer les doigts qui ne touchent plus l'écran.
            if (doigtJoystick >= 0 && !Contient(touchers, doigtJoystick)) doigtJoystick = -1;
            if (doigtRegard >= 0 && !Contient(touchers, doigtRegard)) doigtRegard = -1;

            float rayon = Mathf.Max(1f, Screen.height * rayonJoystick);
            foreach (Toucher t in touchers)
            {
                if (t.id == doigtJoystick)
                {
                    positionJoystick = t.pos;
                    Vector2 v = (t.pos - origineJoystick) / rayon;
                    deplacement = Vector2.ClampMagnitude(v, 1f);
                    course = v.magnitude >= seuilCourse;
                }
                else if (t.id == doigtRegard)
                {
                    regard += t.pos - dernierePosRegard;
                    dernierePosRegard = t.pos;
                }
                else if (doigtJoystick < 0 && t.pos.x < Screen.width * 0.5f)
                {
                    doigtJoystick = t.id;
                    origineJoystick = t.pos;
                    positionJoystick = t.pos;
                }
                else if (doigtRegard < 0 && t.pos.x >= Screen.width * 0.5f)
                {
                    doigtRegard = t.id;
                    dernierePosRegard = t.pos;
                }
            }

            LireClavierSouris(ref deplacement, ref regard, ref course);

            Deplacement = Vector2.ClampMagnitude(deplacement, 1f);
            Regard = regard;
            Course = course;
        }

        static bool Contient(List<Toucher> liste, int id)
        {
            foreach (Toucher t in liste) if (t.id == id) return true;
            return false;
        }

        static void LireTouchers(List<Toucher> sortie)
        {
            sortie.Clear();
#if ENABLE_INPUT_SYSTEM
            Touchscreen ecran = Touchscreen.current;
            if (ecran == null) return;
            foreach (TouchControl tc in ecran.touches)
            {
                UnityEngine.InputSystem.TouchPhase phase = tc.phase.ReadValue();
                if (phase == UnityEngine.InputSystem.TouchPhase.None
                    || phase == UnityEngine.InputSystem.TouchPhase.Ended
                    || phase == UnityEngine.InputSystem.TouchPhase.Canceled)
                    continue;
                sortie.Add(new Toucher { id = tc.touchId.ReadValue(), pos = tc.position.ReadValue() });
            }
#elif ENABLE_LEGACY_INPUT_MANAGER
            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                if (t.phase == UnityEngine.TouchPhase.Ended || t.phase == UnityEngine.TouchPhase.Canceled) continue;
                sortie.Add(new Toucher { id = t.fingerId, pos = t.position });
            }
#endif
        }

        void LireClavierSouris(ref Vector2 deplacement, ref Vector2 regard, ref bool course)
        {
#if ENABLE_INPUT_SYSTEM
            Keyboard kb = Keyboard.current;
            if (kb != null)
            {
                Vector2 k = Vector2.zero;
                if (kb.wKey.isPressed || kb.zKey.isPressed || kb.upArrowKey.isPressed) k.y += 1f;
                if (kb.sKey.isPressed || kb.downArrowKey.isPressed) k.y -= 1f;
                if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) k.x += 1f;
                if (kb.aKey.isPressed || kb.qKey.isPressed || kb.leftArrowKey.isPressed) k.x -= 1f;
                if (k != Vector2.zero) deplacement = k;
                if (kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed) course = true;
            }
            Mouse souris = Mouse.current;
            if (souris != null && souris.rightButton.isPressed)
                regard += souris.delta.ReadValue();
#elif ENABLE_LEGACY_INPUT_MANAGER
            Vector2 k = Vector2.zero;
            if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.Z) || Input.GetKey(KeyCode.UpArrow)) k.y += 1f;
            if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow)) k.y -= 1f;
            if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow)) k.x += 1f;
            if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.Q) || Input.GetKey(KeyCode.LeftArrow)) k.x -= 1f;
            if (k != Vector2.zero) deplacement = k;
            if (Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift)) course = true;

            Vector2 m = Input.mousePosition;
            if (sourisInitialisee && Input.GetMouseButton(1)) regard += m - derniereSouris;
            derniereSouris = m;
            sourisInitialisee = true;
#endif
        }

        void OnGUI()
        {
            if (doigtJoystick < 0) return;
            float rayon = Screen.height * rayonJoystick;
            // OnGUI a l'origine en haut à gauche, les touchers en bas à gauche.
            Vector2 o = new Vector2(origineJoystick.x, Screen.height - origineJoystick.y);
            Vector2 delta = Vector2.ClampMagnitude(positionJoystick - origineJoystick, rayon);
            Vector2 b = new Vector2(o.x + delta.x, o.y - delta.y);
            GUI.Box(new Rect(o.x - rayon, o.y - rayon, rayon * 2f, rayon * 2f), GUIContent.none);
            float r = rayon * 0.4f;
            GUI.Box(new Rect(b.x - r, b.y - r, r * 2f, r * 2f), GUIContent.none);
        }
    }
}
