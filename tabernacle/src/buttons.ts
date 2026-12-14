import { createElement, type IconNode } from "lucide";
export const icon = (data: IconNode) =>
  createElement(data, {
    "aria-hidden": "true",
    width: 20,
    height: 20,
    "stroke-width": 1.65,
  }).outerHTML;
export const btn = (
  action: string,
  label: string,
  image: IconNode | undefined,
  caption = "",
  active?: boolean,
) =>
  '<button data-action="' +
  action +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '" ' +
  (image && !caption ? 'class="icon-only" ' : "") +
  (active === undefined ? "" : 'aria-pressed="' + active + '"') +
  ">" +
  (image ? icon(image) : "") +
  caption +
  "</button>";
