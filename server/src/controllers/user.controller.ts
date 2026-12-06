import type { Request, Response } from "express";
import {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "../validations/user.validation.js";
import UserService from "../services/user/index.js";
import { ApiResponse } from "../utils/api.response.util.js";
import { AUTH_MESSAGE } from "../constants/response.message.js";
import { ApiError } from "../utils/api.error.util.js";
import { toAuthResponse, toTokenResponse } from "../utils/auth.session.util.js";
import {
  clearRefreshCookie,
  deliverRefreshToken,
  isWebClient,
  readRefreshToken,
  requireCsrfHeader,
} from "../utils/refresh.cookie.util.js";

export class UserController {
  static register = async (
    req: Request<unknown, unknown, RegisterInput>,
    res: Response,
  ) => {
    const result = await UserService.register({
      input: req.body,
      deviceInfo: req.get("user-agent"),
    });
    ApiResponse.created(
      res,
      AUTH_MESSAGE.REGISTER_SUCCESS,
      deliverRefreshToken(req, res, toAuthResponse(result)),
    );
  };

  static login = async (
    req: Request<unknown, unknown, LoginInput>,
    res: Response,
  ) => {
    const result = await UserService.login({
      input: req.body,
      deviceInfo: req.get("user-agent"),
      ip: req.ip,
    });
    ApiResponse.ok(
      res,
      AUTH_MESSAGE.LOGIN_SUCCESS,
      deliverRefreshToken(req, res, toAuthResponse(result)),
    );
  };

  static refresh = async (req: Request, res: Response) => {
    const { token, fromCookie } = readRefreshToken(req);
    if (fromCookie) requireCsrfHeader(req);
    if (!token) {
      if (isWebClient(req)) {
        throw ApiError.unauthorized(AUTH_MESSAGE.TOKEN_REFRESHED_INVALID);
      }
      throw ApiError.badRequest(AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED, {
        refresh_token: [AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED],
      });
    }

    try {
      const result = await UserService.refresh({
        input: { refresh_token: token },
      });
      ApiResponse.ok(
        res,
        AUTH_MESSAGE.TOKEN_REFRESHED,
        deliverRefreshToken(req, res, toTokenResponse(result)),
      );
    } catch (error) {
      if (fromCookie) clearRefreshCookie(res);
      throw error;
    }
  };

  static logout = async (req: Request, res: Response) => {
    const { token, fromCookie } = readRefreshToken(req);
    if (fromCookie) requireCsrfHeader(req);
    if (!token && !isWebClient(req)) {
      throw ApiError.badRequest(AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED, {
        refresh_token: [AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED],
      });
    }
    if (token) await UserService.logout({ input: { refresh_token: token } });
    if (fromCookie || isWebClient(req)) clearRefreshCookie(res);
    ApiResponse.noContent(res);
  };

  static logoutAll = async (req: Request, res: Response) => {
    await UserService.logoutAll({ userId: req.user!.id });
    ApiResponse.noContent(res);
  };

  static forgotPassword = async (
    req: Request<unknown, unknown, ForgotPasswordInput>,
    res: Response,
  ) => {
    await UserService.forgotPassword({ input: req.body });
    ApiResponse.accepted(res, AUTH_MESSAGE.PASSWORD_RESET_REQUESTED);
  };

  static resetPassword = async (
    req: Request<unknown, unknown, ResetPasswordInput>,
    res: Response,
  ) => {
    await UserService.resetPassword({ input: req.body });
    ApiResponse.noContent(res);
  };
}
