import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Texto que identifica la sección que falló. */
  label?: string;
}
interface State {
  error: Error | null;
}

/**
 * Contiene un error de render dentro de una sección: sin esto, cualquier fallo
 * desmonta toda la aplicación y deja la pantalla en blanco. Muestra el mensaje
 * real (útil para reportarlo) y permite reintentar.
 * Para que se reinicie al navegar, pasarle un `key` que cambie (p. ej. la ruta).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    console.error(`[${this.props.label ?? 'app'}]`, error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="card card-pad crash" role="alert">
        <b>No se pudo mostrar {this.props.label ?? 'esta sección'}.</b>
        <code>{error.message}</code>
        <button className="btn" onClick={() => this.setState({ error: null })}>Reintentar</button>
      </div>
    );
  }
}
