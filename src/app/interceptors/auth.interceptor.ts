import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (
  req,
  next
) => {
  let tabId = sessionStorage.getItem('tabId');
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem('tabId', tabId);
  }
  // The backend uses a session cookie rather than a bearer token.
  req = req.clone({
    withCredentials: true,
    setHeaders: {
      'X-Tab-Id': tabId
    }
  });

  return next(req);
};