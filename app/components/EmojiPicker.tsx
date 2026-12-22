'use client';

import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';

type Props = {
  onSelect: (emoji: string) => void;
  onClose: () => void;
};

// Opens above the text field, or at the bottom of the screen on phones, where
// it would not fit next to the field
export default function EmojiPicker({ onSelect, onClose }: Props) {
  return (
    <>
      {/* On phones the picker covers the button that toggles it */}
      <button
        type="button"
        aria-label="Close emoji picker"
        className="fixed inset-0 z-50 cursor-default bg-black/60 sm:hidden"
        onClick={onClose}
      />
      <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-2 sm:top-[-28rem] sm:block">
        <Picker
          data={data}
          onEmojiSelect={(emoji: { native: string }) => onSelect(emoji.native)}
        />
      </div>
    </>
  );
}
