interface UserMessageProps {
  content: string;
}

export default function UserMessage({ content }: UserMessageProps) {
  return (
    <div className="flex justify-end">
      <div className="max-w-2xl">
        <div className="bg-[#1a1612] border border-[#2a2520] rounded-sm px-4 py-3 text-sm text-neutral-300 leading-relaxed">
          {content}
        </div>
      </div>
    </div>
  );
}
