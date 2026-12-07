import { Link } from 'react-router-dom';
import { Frog } from '../components/Frog';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-pond px-4 text-center">
      <Frog size={120} awake />
      <h1 className="mt-4 font-display text-3xl font-extrabold text-frog-900 dark:text-white">This lily pad is empty.</h1>
      <p className="mt-2 text-slate-600 dark:text-frog-200">We couldn’t find that page.</p>
      <Link to="/" className="mt-6 rounded-xl bg-frog-600 px-5 py-2.5 font-semibold text-white shadow-soft hover:bg-frog-700 focus-ring">Hop back home</Link>
    </div>
  );
}
