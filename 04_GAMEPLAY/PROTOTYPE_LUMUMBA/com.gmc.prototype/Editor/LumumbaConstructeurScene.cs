// GAME GMC, prototype Lumumba (T27).
// Menu « GMC > Construire la scène Lumumba » : automatise les étapes d'import décrites dans
// 02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/LISEZMOI.md, puis ajoute le personnage temporaire,
// la caméra et l'affichage de test. Relançable : demande confirmation avant de remplacer
// le FBX copié ou la scène existante.

using System.IO;
using GMC.Prototype;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace GMC.Prototype.Outils
{
    public static class LumumbaConstructeurScene
    {
        const string FbxDansDepot = "02_ENVIRONMENTS/01_LUMUMBA/EXPORT_UNITY/lumumba_blockout_unity.fbx";
        const string FbxAsset = "Assets/GMC/Environnements/Lumumba/lumumba_blockout_unity.fbx";
        const string SceneAsset = "Assets/GMC/Scenes/Lumumba_Prototype.unity";
        const string Titre = "GMC : scène Lumumba";

        // Personnage temporaire (ARTISTIC) : à remplacer par la mascotte.
        const float HauteurJoueur = 1.2f;
        const float RayonJoueur = 0.3f;

        [MenuItem("GMC/Construire la scène Lumumba")]
        public static void Construire()
        {
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;

            string racineProjet = Path.GetDirectoryName(Application.dataPath);
            string racineDepot = TrouverRacineDepot(racineProjet);
            if (racineDepot == null)
            {
                EditorUtility.DisplayDialog(Titre,
                    "Dépôt GAME GMC introuvable au-dessus de :\n" + racineProjet +
                    "\n\nLe projet Unity doit être créé dans 04_GAMEPLAY/UNITY_GMC du dépôt (voir 04_GAMEPLAY/PROTOTYPE_LUMUMBA/LISEZMOI.md).",
                    "OK");
                return;
            }

            string source = Path.Combine(racineDepot, FbxDansDepot);
            if (!File.Exists(source))
            {
                EditorUtility.DisplayDialog(Titre, "FBX introuvable :\n" + source +
                    "\n\nRégénérer l'export avec 09_TOOLS/BLENDER/export_lumumba_unity.py.", "OK");
                return;
            }

            if (!CopierFbx(source, racineProjet)) return;
            if (!RegierImport()) return;

            string cheminScene = Path.Combine(racineProjet, SceneAsset);
            if (File.Exists(cheminScene) && !EditorUtility.DisplayDialog(Titre,
                    "La scène " + SceneAsset + " existe déjà.\nLa reconstruire ? Les modifications faites à la main dans cette scène seront perdues.",
                    "Reconstruire", "Annuler"))
                return;

            ConstruireScene();
        }

        static string TrouverRacineDepot(string depart)
        {
            DirectoryInfo dossier = new DirectoryInfo(depart);
            while (dossier != null)
            {
                if (File.Exists(Path.Combine(dossier.FullName, "AGENTS.md"))
                    && Directory.Exists(Path.Combine(dossier.FullName, "02_ENVIRONMENTS")))
                    return dossier.FullName;
                dossier = dossier.Parent;
            }
            return null;
        }

        static bool CopierFbx(string source, string racineProjet)
        {
            string destination = Path.Combine(racineProjet, FbxAsset);
            Directory.CreateDirectory(Path.GetDirectoryName(destination));

            if (File.Exists(destination))
            {
                if (FichiersIdentiques(source, destination)) return true;
                if (!EditorUtility.DisplayDialog(Titre,
                        "Le FBX du dépôt a changé depuis la dernière copie.\nRemplacer la copie dans " + FbxAsset + " ?",
                        "Remplacer", "Annuler"))
                    return false;
            }

            File.Copy(source, destination, true);
            AssetDatabase.ImportAsset(FbxAsset, ImportAssetOptions.ForceUpdate);
            return true;
        }

        static bool FichiersIdentiques(string a, string b)
        {
            FileInfo fa = new FileInfo(a), fb = new FileInfo(b);
            if (fa.Length != fb.Length) return false;
            byte[] da = File.ReadAllBytes(a), db = File.ReadAllBytes(b);
            for (int i = 0; i < da.Length; i++) if (da[i] != db[i]) return false;
            return true;
        }

        // Réglages de l'onglet Model (LISEZMOI de l'export, étape 2).
        static bool RegierImport()
        {
            ModelImporter importeur = AssetImporter.GetAtPath(FbxAsset) as ModelImporter;
            if (importeur == null)
            {
                EditorUtility.DisplayDialog(Titre, "Unity n'a pas importé " + FbxAsset + " comme modèle 3D.", "OK");
                return false;
            }
            bool change = false;
            if (!Mathf.Approximately(importeur.globalScale, 1f)) { importeur.globalScale = 1f; change = true; }
            if (!importeur.useFileScale) { importeur.useFileScale = true; change = true; }
            if (importeur.addCollider) { importeur.addCollider = false; change = true; }
            if (!importeur.generateSecondaryUV) { importeur.generateSecondaryUV = true; change = true; }
            if (change) importeur.SaveAndReimport();
            return true;
        }

        static void ConstruireScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            // Environnement (étape 3), détaché du FBX pour pouvoir retirer les rendus des collisions.
            GameObject modele = AssetDatabase.LoadAssetAtPath<GameObject>(FbxAsset);
            GameObject env = (GameObject)PrefabUtility.InstantiatePrefab(modele, scene);
            PrefabUtility.UnpackPrefabInstance(env, PrefabUnpackMode.Completely, InteractionMode.AutomatedAction);
            env.name = "Lumumba_Blockout";
            env.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
            env.transform.localScale = Vector3.one;

            int nbCol = 0, nbVis = 0;
            foreach (Transform t in env.GetComponentsInChildren<Transform>(true))
            {
                GameObject go = t.gameObject;
                if (go.name.StartsWith("COL_"))
                {
                    // Étape 4 : pas de rendu, Mesh Collider non convexe et statique.
                    MeshFilter mf = go.GetComponent<MeshFilter>();
                    MeshRenderer mr = go.GetComponent<MeshRenderer>();
                    if (mr != null) Object.DestroyImmediate(mr);
                    MeshCollider mc = go.GetComponent<MeshCollider>();
                    if (mc == null) mc = go.AddComponent<MeshCollider>();
                    mc.sharedMesh = mf != null ? mf.sharedMesh : null;
                    mc.convex = false;
                    go.isStatic = true;
                    nbCol++;
                }
                else if (go.name.StartsWith("VIS_"))
                {
                    // Étape 5 : visuels statiques, sans collision.
                    go.isStatic = true;
                    nbVis++;
                }
            }

            // Personnage temporaire.
            GameObject joueur = new GameObject("GMC_Personnage_Temporaire");
            CharacterController cc = joueur.AddComponent<CharacterController>();
            cc.height = HauteurJoueur;
            cc.radius = RayonJoueur;
            cc.center = new Vector3(0f, HauteurJoueur * 0.5f, 0f);
            cc.stepOffset = 0.3f;
            GmcJoueur gj = joueur.AddComponent<GmcJoueur>();
            joueur.transform.position = new Vector3(gj.apparitionXZ.x, 0.1f, gj.apparitionXZ.y);

            GameObject corps = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            corps.name = "Corps (capsule temporaire)";
            Object.DestroyImmediate(corps.GetComponent<Collider>());
            corps.transform.SetParent(joueur.transform, false);
            corps.transform.localPosition = new Vector3(0f, HauteurJoueur * 0.5f, 0f);
            corps.transform.localScale = new Vector3(RayonJoueur * 2f, HauteurJoueur * 0.5f, RayonJoueur * 2f);

            GameObject nez = GameObject.CreatePrimitive(PrimitiveType.Cube);
            nez.name = "Repère avant";
            Object.DestroyImmediate(nez.GetComponent<Collider>());
            nez.transform.SetParent(joueur.transform, false);
            nez.transform.localPosition = new Vector3(0f, HauteurJoueur * 0.75f, RayonJoueur);
            nez.transform.localScale = new Vector3(0.15f, 0.15f, 0.2f);

            // Caméra.
            Camera cam = Object.FindFirstObjectByType<Camera>();
            if (cam == null)
            {
                cam = new GameObject("Main Camera").AddComponent<Camera>();
                cam.tag = "MainCamera";
            }
            cam.farClipPlane = 1000f;
            GmcCamera suivi = cam.gameObject.AddComponent<GmcCamera>();
            suivi.cible = joueur.transform;
            gj.cameraRef = cam.transform;

            // Contrôles et affichage de test.
            GameObject systeme = new GameObject("GMC_Systeme_Prototype");
            systeme.AddComponent<GmcControles>();
            GmcHudPrototype hud = systeme.AddComponent<GmcHudPrototype>();
            hud.joueur = joueur.transform;

            Directory.CreateDirectory(Path.Combine(Path.GetDirectoryName(Application.dataPath), Path.GetDirectoryName(SceneAsset)));
            EditorSceneManager.SaveScene(scene, SceneAsset);
            AjouterAuxScenesDeBuild();

            Debug.Log("[GMC] Scène construite : " + SceneAsset + " (" + nbVis + " objets VIS_, " + nbCol + " objets COL_).");
            EditorUtility.DisplayDialog(Titre,
                "Scène construite : " + SceneAsset + "\n" + nbVis + " objets visuels, " + nbCol + " objets de collision.\n\nAppuyer sur Play pour tester.",
                "OK");
        }

        static void AjouterAuxScenesDeBuild()
        {
            EditorBuildSettingsScene[] scenes = EditorBuildSettings.scenes;
            foreach (EditorBuildSettingsScene s in scenes)
                if (s.path == SceneAsset) return;
            EditorBuildSettingsScene[] nouvelles = new EditorBuildSettingsScene[scenes.Length + 1];
            scenes.CopyTo(nouvelles, 0);
            nouvelles[scenes.Length] = new EditorBuildSettingsScene(SceneAsset, true);
            EditorBuildSettings.scenes = nouvelles;
        }
    }
}
