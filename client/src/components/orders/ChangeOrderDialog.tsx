import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, changeOrder, type OrderAction } from '@/lib/api';
import { STAGE_LABELS } from '@/lib/labels';
import type { ActionableOrder } from '@/lib/types';

const NAME_KEY = 'papertrail.actor';

function describe(action: OrderAction, order: ActionableOrder) {
  const current = STAGE_LABELS[order.stage];
  switch (action) {
    case 'advance': {
      const next = order.actions.advanceTo ? STAGE_LABELS[order.actions.advanceTo] : '';
      return {
        title: `Move to ${next}?`,
        description: `${order.reference} will move from ${current} to ${next}. Orders cannot move back a stage.`,
        confirm: `Move to ${next}`,
      };
    }
    case 'hold':
      return {
        title: 'Put on hold?',
        description: `${order.reference} will stop at ${current}. Its due date does not change.`,
        confirm: 'Put on hold',
      };
    case 'resume': {
      const previous = order.heldFrom ? STAGE_LABELS[order.heldFrom] : 'its earlier stage';
      return {
        title: 'Take off hold?',
        description: `${order.reference} will return to ${previous}.`,
        confirm: 'Take off hold',
      };
    }
    case 'chase':
      return {
        title: 'I chased this',
        description: `${order.reference} will leave Today's 10 for now, and come back if it is still waiting. The customer is not told.`,
        confirm: 'Save',
      };
  }
}

interface Props {
  action: OrderAction;
  /**
   * The order as it was when the dialog opened. It must not update while the dialog is open:
   * its version proves which stage the person was looking at when they confirmed.
   */
  order: ActionableOrder;
  onClose: () => void;
}

export function ChangeOrderDialog({ action, order, onClose }: Props) {
  const queryClient = useQueryClient();
  const [actor, setActor] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  // The reason for a hold, or the note about a chase.
  const [details, setDetails] = useState('');
  // A ref changes at once. `isPending` changes on the next render, too late for a fast double click.
  const submitting = useRef(false);
  const text = describe(action, order);

  const change = useMutation({
    mutationFn: changeOrder,
    onSuccess: (updated) => {
      localStorage.setItem(NAME_KEY, actor.trim());
      queryClient.setQueryData(['order', order.reference], updated);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['today'] });
      toast.success(
        action === 'chase'
          ? `Chase saved for ${updated.reference}`
          : `${updated.reference} is now: ${STAGE_LABELS[updated.stage]}`,
      );
      onClose();
    },
    onError: (error) => {
      submitting.current = false;
      // Someone else changed the order. Close, and show how it looks now.
      if (error instanceof ApiError && error.code === 'STALE_ORDER') {
        queryClient.invalidateQueries({ queryKey: ['order', order.reference] });
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['today'] });
        toast.error(error.message);
        onClose();
      }
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    change.mutate({
      reference: order.reference,
      action,
      actor,
      version: order.version,
      ...(action === 'hold' && { reason: details }),
      ...(action === 'chase' && { note: details }),
    });
  }

  const needsDetails = action === 'hold' || action === 'chase';
  const incomplete = !actor.trim() || (needsDetails && !details.trim());

  return (
    <Dialog open onOpenChange={(open) => !open && !change.isPending && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{text.title}</DialogTitle>
            <DialogDescription>{text.description}</DialogDescription>
          </DialogHeader>

          {needsDetails && (
            <div className="grid gap-1.5">
              <Label htmlFor="details">{action === 'hold' ? 'Reason' : 'What happened?'} (required)</Label>
              <Textarea
                id="details"
                required
                maxLength={500}
                placeholder={
                  action === 'hold'
                    ? 'For example: passport scan unreadable'
                    : 'For example: called the office, they expect it on Thursday'
                }
                value={details}
                onChange={(event) => setDetails(event.target.value)}
              />
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="actor">Your name (saved in the history)</Label>
            <Input
              id="actor"
              required
              maxLength={80}
              autoComplete="name"
              value={actor}
              onChange={(event) => setActor(event.target.value)}
            />
          </div>

          {change.error && (
            <p role="alert" className="text-sm font-medium text-red-800">
              {change.error.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={change.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={incomplete || change.isPending}>
              {change.isPending ? 'Saving…' : text.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
