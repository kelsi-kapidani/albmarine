import { useState } from 'react';
import { AdminTable } from '../../portal_components/PortalCollection';
import { QuestionEditor } from '../../portal_components/AdminEditors';
import { adminQuestionFields, adminQuestionQueries, QuestionsData } from '../../portal_components/QuestionBank';
import type { QuestionResponse } from '../../slices/questionAPI';

export function AdminQuestions() {
    const [editor, setEditor] = useState<QuestionResponse | 'new' | null>(null);
    return (
        <>
            <AdminTable title="Manage Questions" description="Browse the question bank by text, type, or tag."
                itemName="question" itemPlural="questions" dataSource={QuestionsData} fields={adminQuestionFields} queryMap={adminQuestionQueries}
                defaultSort="created:desc" rowLabel={question => question.description}
                viewTo={question => '/portal/admin/questions/' + question.id} onEdit={setEditor} onCreate={() => setEditor('new')} />
            {editor && <QuestionEditor key={editor === 'new' ? 'new' : editor.id} question={editor === 'new' ? undefined : editor}
                close={() => setEditor(null)} />}
        </>
    );
}
