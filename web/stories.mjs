// Line drawings for the two everyday objects being compared.
const icons = {
  book: 'M3 6 Q10 3 16 8 Q22 3 29 6 V26 Q22 23 16 28 Q10 23 3 26 Z M16 8 V28 M7 11 L12 12 M7 15 L12 16 M7 19 L12 20 M20 12 L25 11 M20 16 L25 15 M20 20 L25 19',
  comment: 'M5 5 H27 Q29 5 29 7 V21 Q29 23 27 23 H15 L8 29 V23 H5 Q3 23 3 21 V7 Q3 5 5 5 Z M8 11 H24 M8 16 H19',
  passport: 'M6 3 H23 Q26 3 26 6 V26 Q26 29 23 29 H6 Z M10 3 V29 M14 22 H22 M23 14 A5 5 0 1 1 13 14 A5 5 0 1 1 23 14 Z M13 14 H23 M18 9 Q14 14 18 19 Q22 14 18 9',
  phone: 'M9 2 H23 Q26 2 26 5 V27 Q26 30 23 30 H9 Q6 30 6 27 V5 Q6 2 9 2 Z M14 6 H18 M15 26 H17 M19 13 A3 3 0 1 1 13 13 A3 3 0 1 1 19 13 Z M11 21 Q16 14 21 21',
  label: 'M6 3 H26 L24 10 V22 L26 29 H6 L8 22 V10 Z M7 7 H25 M7 25 H25 M12 12 H20 M12 16 H18 M12 20 H20',
  receipt: 'M6 3 L11 6 L16 3 L21 6 L26 3 V29 L21 26 L16 29 L11 26 L6 29 Z M11 11 H16 M20 11 H21 M11 15 H16 M20 15 H21 M11 21 H21',
  form: 'M6 3 H20 L26 9 V29 H6 Z M20 3 V9 H26 M11 13 H21 M11 17 H21 M11 22 L14 25 L21 20',
};
export function drawing(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', icons[name] || icons.form);
  svg.append(path);
  return svg;
}
