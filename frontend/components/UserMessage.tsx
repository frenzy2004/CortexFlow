interface UserMessageProps {
  content: string;
}

export default function UserMessage({ content }: UserMessageProps) {
  return (
    <div className="flex justify-end">
      <div className="max-w-2xl">
        <div className="bg-indigo-600 rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white">
          {content}
        </div>
      </div>
    </div>
  );
}
