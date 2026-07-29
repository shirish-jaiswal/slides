import { getLayouts } from '../lib/excelLoader';
import LayoutSelector from '../components/LayoutSelector';
import DynamicForm from '../components/DynamicForm';
import SlideCanvas from '../components/SlideCanvas';
import DeckEditor from '../components/DeckEditor';
import { LayoutConfig } from '../types';

export default async function Page() {
  const layouts: LayoutConfig[] = await getLayouts();

  // For now show the DeckEditor which includes layout management and slide creation
  return (
    <div>
      <DeckEditor />
    </div>
  );
}
