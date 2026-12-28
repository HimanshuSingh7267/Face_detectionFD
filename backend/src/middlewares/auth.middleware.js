import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/generateToken.js';

export async function protect(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required. Missing Bearer token.'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new ApiError(401, 'Authentication required. Empty token.'));
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (error) {
    const msg =
      error.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Invalid authentication token.';
    return next(new ApiError(401, msg));
  }

  try {
    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.'));
    }
    if (!user.isActive) {
      return next(new ApiError(403, 'Account is deactivated.'));
    }
    if ((user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)) {
      return next(new ApiError(401, 'Session has been revoked. Please log in again.'));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
