import type { ReactNode } from "react";
import { Modal } from "./Modal";

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal title={title} variant="drawer" onClose={onClose}>
      {children}
    </Modal>
  );
}
