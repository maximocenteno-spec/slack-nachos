import { createContext, useContext, type DragEvent, type KeyboardEvent } from 'react';
type Id = number | string;
export interface MessageDragControls {
  enabled: boolean;
  draggedId: Id | null;
  target: { id: Id; position: 'before' | 'after' } | null;
  start: (event: DragEvent<HTMLElement>, id: Id) => void;
  over: (event: DragEvent<HTMLLIElement>, id: Id) => void;
  drop: (event: DragEvent<HTMLLIElement>, id: Id) => void;
  end: () => void;
  key: (event: KeyboardEvent<HTMLButtonElement>, id: Id) => void;
}
export const MessageDragContext = createContext<MessageDragControls | null>(null);
export const useMessageDrag = () => useContext(MessageDragContext);
