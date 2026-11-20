import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (
  req,
  next
) => {
  // The backend uses a session cookie rather than a bearer token.
  req = req.clone({
    withCredentials: true
  });

  return next(req);
};