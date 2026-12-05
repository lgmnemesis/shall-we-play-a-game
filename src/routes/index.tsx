import { createFileRoute } from "@tanstack/react-router";
import { JoshuaTerminal } from "@/components/joshua/terminal";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <JoshuaTerminal />;
}
