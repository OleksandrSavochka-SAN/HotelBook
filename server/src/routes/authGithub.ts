import { Router } from 'express';
import { AuthService } from '../services/authService';

const router = Router();

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID!;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

router.get('/', (_req, res) => {
  const url = `https://github.com/login/oauth/authorize?client_id=${GITHUB_CLIENT_ID}&scope=read:user`;
  res.redirect(url);
});

router.get('/callback', async (req, res) => {
  const code = req.query.code as string;

  if (!code) {
    res.redirect(`${FRONTEND_URL}/login?error=no_code`);
    return;
  }

  try {
    const { token } = await AuthService.loginWithGithub(code);
    res.redirect(`${FRONTEND_URL}/github-callback?token=${token}`);
  } catch (error) {
    console.error('GitHub OAuth error:', error);
    res.redirect(`${FRONTEND_URL}/login?error=github_failed`);
  }
});

export default router;
