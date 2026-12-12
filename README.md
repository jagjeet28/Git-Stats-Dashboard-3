# git-stats (React) - Evaluation 3

    npm install
    npm run dev        # http://localhost:5173
    npm test           # 11 tests (Vitest + React Testing Library)
    npm run build      # production build in /dist

## Live on Vercel (public)
1. Push to GitHub (node_modules, .env, dist are ignored).
2. vercel.com -> Add New -> Project -> import repo -> Deploy.
3. Create a GitHub OAuth App (callback = https://YOUR-SITE.vercel.app/api/auth/callback).
4. Vercel -> Settings -> Environment Variables: GITHUB_TOKEN, VITE_USE_PROXY=true, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, SESSION_SECRET. Then Redeploy.
See .env.example.
