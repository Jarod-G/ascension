# Ascension, le site

Suivi de poids, sport et repas façon RPG, synchronisé avec l'app Android. Aucune donnée personnelle dans ce dépôt : elles sont dans une base Supabase, lisible uniquement après connexion.

1. Supabase : crée un projet gratuit, colle `supabase.sql` dans SQL Editor et lance-le.
2. Authentication, Users, Add user : crée ton compte. Puis désactive les inscriptions (Allow new users to sign up).
3. Renseigne `config.json` avec l'URL du projet et la clé « publishable » (publique par nature). Jamais la clé « secret ».
4. GitHub, Settings, Pages : Deploy from a branch, `main`, dossier racine.
