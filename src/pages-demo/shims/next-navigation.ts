export function useRouter() {
  return {
    push(url: string) {
      const target = url.startsWith("/") ? `#${url}` : url;
      window.location.hash = target;
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    replace(url: string) {
      const target = url.startsWith("/") ? `#${url}` : url;
      window.location.replace(target);
    },
    refresh() {
      window.dispatchEvent(new Event("demo-state-updated"));
    },
    back() {
      window.history.back();
    }
  };
}
