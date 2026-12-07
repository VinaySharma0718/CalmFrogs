import { Component, type ReactNode } from 'react';
import { Frog } from './Frog';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-frog-50 px-4 text-center">
        <Frog size={110} awake />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-frog-900">Something went wrong.</h1>
        <p className="mt-2 max-w-md text-slate-600">Your data is still saved in this browser. Try reloading the page.</p>
        <button onClick={() => window.location.reload()} className="mt-6 rounded-xl bg-frog-600 px-5 py-2.5 font-semibold text-white">Reload</button>
      </div>
    );
  }
}
