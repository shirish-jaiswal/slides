export type FieldType = 'text' | 'textarea' | 'image';

export interface FieldDefinition {
  name: string;
  label: string;
  type: FieldType;
  // Optional placement/size (percent of slide) used by the visual editor
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  // Optional per-field style override
  style?: Partial<FieldStyle>;
  // Whether this field should be shown as a form input for slide creation
  isInput?: boolean;
  // Default content for static placeholders (shown when not collecting user input)
  defaultText?: string;
}

export interface FieldStyle {
  fontFamily: string;
  fontSize: number; // px
  fontColor: string; // hex
  textAlign: 'left' | 'center' | 'right' | 'justify';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  fontWeight: string;
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  lineHeight: number;
  marginBottom: number; // px
  padding: number; // px
  letterSpacing: number; // px
}

export interface LayoutConfig {
  id: string;
  name: string;
  description: string;
  fields: FieldDefinition[];
  styles: Record<string, FieldStyle>;
  // Optional slide background image URL
  backgroundImage?: string;
}
