/**
 * Style System Entry Point
 *
 * FDM-inspired CSS architecture:
 * - tokens: Primitive values (branded types)
 * - patterns: Validated combinations (smart constructors)
 * - global: Base styles
 */

// Tokens (values only, no CSS generated)
export * from './tokens.css';

// Patterns (style classes)
export * from './patterns.css';

// Global styles (side effect import)
import './global.css';
