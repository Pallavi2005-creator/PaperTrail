import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';

/**
 * Goes back to the page the person came from. Someone who opened this address directly has no
 * earlier page here: they go to `fallback`, or see no button if there is none.
 */
export function BackButton({ fallback }: { fallback?: string }) {
  const navigate = useNavigate();
  // React Router numbers the pages of a visit from 0.
  const cameFromAnotherPage = window.history.state?.idx > 0;

  if (!cameFromAnotherPage && !fallback) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      className="mb-5 hover:border-primary hover:text-primary"
      onClick={() => (cameFromAnotherPage ? navigate(-1) : navigate(fallback ?? '/'))}
    >
      <ArrowLeft aria-hidden /> Back
    </Button>
  );
}
