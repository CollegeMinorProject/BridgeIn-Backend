import { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/token.util";

// Tells TypeScript that it is safe to use req.user
declare global {
  namespace Express {
    interface Request {
      user?: string; 
    }
  }
}

export const isLoggedInMiddleWare = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).send("Not authorised");
    return;
  }
  const accessToken = authHeader.split(" ")[1];
  try {
    const payload = verifyAccessToken(accessToken) as { _id: string };
    (req as Request & { user: string }).user = payload._id;
  } catch (error) {
    res.status(401).send("Not authorised");
    return;
  }
  next();
<<<<<<< HEAD
};

export function readViewerIfAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.headers.authorization === undefined) return next();
  return isLoggedInMiddleWare(req, res, next);
}
=======
};
>>>>>>> f06d3345600cb5cf1db3807b038ee4d35032fe39
