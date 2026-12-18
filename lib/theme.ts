// 다크/라이트 모드 상태. 기준은 <html>의 `dark` 클래스 하나이고, 고른 값은 localStorage에 저장한다.
// 서버는 사용자의 선택을 알 수 없으므로 첫 화면은 THEME_INIT_SCRIPT가 칠하기 전에 클래스를 맞춘다.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

// 루트 레이아웃 <head>에서 동기로 실행된다. 저장된 값이 없으면 운영체제 설정을 따른다.
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}})()`;

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 저장할 수 없어도(사생활 보호 모드 등) 이번 화면에서는 바뀐 테마를 그대로 쓴다.
  }
}

// <html> 클래스가 바뀔 때 알려 준다. useSyncExternalStore의 subscribe로 쓴다.
export function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
