// Глобальные типы
declare global {
  interface Window {
    __DITABLE_CONFIG__?: {
      apiUrl: string;
      wsUrl: string;
      version: string;
    };
  }
}

// Типы для CSS модулей
declare module "*.module.css" {
  const classes: { [key: string]: string };
  export default classes;
}

declare module "*.module.scss" {
  const classes: { [key: string]: string };
  export default classes;
}

// Типы для ассетов
declare module "*.svg" {
  import React = require("react");
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement>>;
  const src: string;
  export default src;
}

declare module "*.png" {
  const content: string;
  export default content;
}

declare module "*.jpg" {
  const content: string;
  export default content;
}
