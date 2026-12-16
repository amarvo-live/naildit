// Nail'd it — /book
// Short link for the booking section: sends the visitor straight to the booking form.
export function onRequest(context) {
  const url = new URL(context.request.url);
  url.pathname = "/";
  url.hash = "book";
  return Response.redirect(url.toString(), 302);
}
