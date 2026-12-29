import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface Props {
  title: string;
  error: Error;
  onRetry: () => void;
}

export function ErrorMessage({ title, error, onRetry }: Props) {
  return (
    <Alert className="border-red-200 bg-red-50 text-red-900">
      <CircleAlert aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="text-red-900">
        <p>{error.message}</p>
        <Button variant="outline" size="sm" className="mt-2 text-foreground" onClick={onRetry}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
