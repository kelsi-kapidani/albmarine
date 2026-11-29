import { Alert, Button, Card, Flex, Modal, Spin } from 'antd';
import { UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AdminStatus, formatAdminDate } from '../../portal_components/PortalCollection';
import { DocumentEditor, QuestionEditor, UserEditor } from '../../portal_components/AdminEditors';
import { PortalFacts, PortalPage, PortalViewer, portalBlue, portalBorder, portalError, portalResourceUrl, usePortalId } from '../../portal_components/PortalPage';
import { QuestionCard, type DraftAnswer } from '../../portal_components/QuestionCard';
import { SelectedQuestions } from '../../portal_components/QuestionBank';
import { TestEditor, TestSummary } from '../../portal_components/TestEditor';
import { useDeleteUsersMutation, useGetUserQuery } from '../../slices/userAPI';
import { useDeleteQuestionsMutation, useGetQuestionQuery } from '../../slices/questionAPI';
import { useDeleteTestsMutation, useGetTestQuery, useGetTestQuestionsQuery } from '../../slices/testAPI';
import { useDeleteDocumentsMutation, useGetDocumentQuery } from '../../slices/documentAPI';
import { useDeleteTestResultsMutation, useGetTestResultQuery } from '../../slices/testResultAPI';
import { ResultFacts, ReviewResult } from '../student/ReviewResult';
import { StudentCertificates, StudentResults, formatDocumentSize } from '../student/StudentRecords';

type RecordPage = { id: number; viewerId: number };
type DisplayProps = {
    section: string; title: string; item: string; onEdit?: () => void; onRemove?: () => Promise<void>;
    children: ReactNode; actions?: ReactNode;
};

function AdminRecord({ section, title, item, onEdit, onRemove, actions, children }: DisplayProps) {
    const navigate = useNavigate();
    const back = '/portal/admin/' + section;
    const [confirm, setConfirm] = useState(false);
    const [busy, setBusy] = useState(false);
    const [failure, setFailure] = useState('');

    async function remove() {
        if (busy || !onRemove) return;
        setBusy(true);
        setFailure('');
        try {
            await onRemove();
            navigate(back, { replace: true });
        } catch (error) {
            setFailure(portalError(error, 'Delete failed. Please try again.'));
            setBusy(false);
        }
    }

    return (
        <PortalPage title={title} back={back} backLabel={'Back to ' + section}>
            <Flex vertical gap={18}>
                <Flex justify="end" wrap gap={8}>
                    {actions}
                    {!!onEdit && <Button type="primary" onClick={onEdit}>Edit {item}</Button>}
                    {!!onRemove && <Button danger onClick={() => { setFailure(''); setConfirm(true); }}>Delete {item}</Button>}
                </Flex>
                {children}
            </Flex>
            <Modal centered className="portal-dialog portal-confirmation" open={confirm} title={'Delete this ' + item + '?'}
                okText="Delete" okButtonProps={{ danger: true }}
                onOk={() => void remove()} confirmLoading={busy} cancelButtonProps={{ disabled: busy }}
                onCancel={() => { if (!busy) setConfirm(false); }} maskClosable={false} closable={!busy} keyboard={!busy}>
                <p><strong>{title}</strong> will be removed from the active list. This is not a permanent delete.</p>
                {!!failure && <Alert showIcon type="error" message={failure} />}
            </Modal>
        </PortalPage>
    );
}

function RecordState({ loading, section }: { loading: boolean; section: string }) {
    return <PortalPage title={loading ? 'Loading details' : 'Record unavailable'} back={'/portal/admin/' + section} backLabel={'Back to ' + section}>
        {loading ? <Spin /> : <Alert showIcon type="warning" message="The record could not be loaded." />}
    </PortalPage>;
}

function DetailsRoute({ children }: { children: (props: RecordPage) => ReactNode }) {
    const id = usePortalId();
    if (!id) return <PortalPage title="Record not found" />;
    return <PortalViewer admin>{viewerId => children({ id, viewerId })}</PortalViewer>;
}

function UserDetails({ id, viewerId }: RecordPage) {
    const { currentData: user, isFetching, isError } = useGetUserQuery({ id, viewerId });
    const [remove] = useDeleteUsersMutation();
    const [editing, setEditing] = useState(false);
    if (!user || isError) return <RecordState loading={isFetching} section="users" />;

    return (
        <AdminRecord section="users" title={user.firstName + ' ' + user.lastName} item="user"
            onEdit={user.deletedAt ? undefined : () => setEditing(true)}
            onRemove={user.deletedAt || user.id === viewerId ? undefined : () => remove({ id }).unwrap()}>
            <PortalFacts heading="Profile information"
                lead={<div aria-hidden="true" style={{ width: 100, height: 100, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#eef3f7', color: portalBlue }}>
                    <UserRound size={40} />
                </div>}
                items={[
                    { label: 'Email', children: user.email },
                    { label: 'Phone number', children: user.phoneNumber ?? '—' },
                    { label: 'Role', children: user.role },
                    { label: 'Status', children: <AdminStatus>{user.status}</AdminStatus> },
                    { label: 'Joined', children: formatAdminDate(user.createdAt) },
                    { label: 'User ID', children: user.id },
                ]} />
            <StudentCertificates ownerId={id} />
            <StudentResults ownerId={id} />
            {editing && <UserEditor user={user} close={() => setEditing(false)} />}
        </AdminRecord>
    );
}

function QuestionDetails({ id, viewerId }: RecordPage) {
    const { currentData: question, isFetching, isError } = useGetQuestionQuery({ id, viewerId });
    const [remove] = useDeleteQuestionsMutation();
    const [editing, setEditing] = useState(false);
    const [answer, setAnswer] = useState<DraftAnswer>();
    if (!question || isError) return <RecordState loading={isFetching} section="questions" />;

    return (
        <AdminRecord section="questions" title="Question details" item="question"
            onEdit={question.deletedAt ? undefined : () => setEditing(true)}
            onRemove={question.deletedAt ? undefined : () => remove({ id }).unwrap()}>
            <PortalFacts heading="Question information" items={[
                { label: 'Question ID', children: question.id },
                { label: 'Type', children: question.questionType === 'alternatives' ? 'Multiple choice' : 'Open-ended' },
                { label: 'Tag', children: question.tag ?? '—' },
                { label: 'Correct alternative', children: question.correctAlternativeIndex === null ? 'Manually reviewed' :
                    question.alternatives?.[question.correctAlternativeIndex] ?? '—' },
            ]} />
            <Card title="Student preview" style={portalBorder}>
                <QuestionCard question={question} number={1} answer={answer} onAnswer={setAnswer} />
            </Card>
            {editing && <QuestionEditor question={question} close={() => { setEditing(false); setAnswer(undefined); }} />}
        </AdminRecord>
    );
}

function TestDetails({ id, viewerId }: RecordPage) {
    const navigate = useNavigate();
    const { currentData: test, isFetching, isError } = useGetTestQuery({ id, viewerId });
    const questions = useGetTestQuestionsQuery({ id, viewerId });
    const [remove] = useDeleteTestsMutation();
    if (!test || isError) return <RecordState loading={isFetching} section="tests" />;

    return (
        <AdminRecord section="tests" title={test.name} item="test"
            onEdit={test.deletedAt ? undefined : () => navigate('/portal/admin/tests/' + id + '/edit')}
            onRemove={test.deletedAt ? undefined : () => remove({ id }).unwrap()}>
            <TestSummary test={test} />
            <Card title={test.selectionMode === 'fixed' ? 'Questions in this test' : 'Questions in the pool'} style={portalBorder}>
                {questions.currentData ? <>
                    {!!questions.currentData.unavailableQuestionIds.length && <Alert showIcon type="warning"
                        message="Some questions in this test are no longer available." style={{ marginBottom: 12 }} />}
                    <SelectedQuestions questions={questions.currentData.questions}
                        onView={questionId => navigate('/portal/admin/questions/' + questionId)} />
                </> : questions.isFetching ? <Spin /> : <Alert type="error" showIcon message="Could not load the test questions." />}
            </Card>
        </AdminRecord>
    );
}

function EditTestPage({ id, viewerId }: RecordPage) {
    const navigate = useNavigate();
    const { currentData: test, isFetching, isError } = useGetTestQuery({ id, viewerId });
    if (!test || test.deletedAt || isError) return <RecordState loading={isFetching} section="tests" />;
    const back = '/portal/admin/tests/' + id;

    return <PortalPage title={'Edit ' + test.name} back={back} backLabel="Back to test details">
        <TestEditor test={test} embedded close={() => navigate(back, { replace: true })} />
    </PortalPage>;
}

function ResultDetails({ id, viewerId }: RecordPage) {
    const navigate = useNavigate();
    const { currentData: result, isFetching, isError } = useGetTestResultQuery({ id, viewerId });
    const [remove] = useDeleteTestResultsMutation();
    if (!result || isError) return <RecordState loading={isFetching} section="results" />;

    return (
        <AdminRecord section="results" title={result.test.name + ' result'} item="result"
            actions={<Button type="primary" onClick={() => navigate('/portal/admin/results/' + id + '?view=full')}>Review result</Button>}
            onRemove={result.deletedAt ? undefined : () => remove({ id }).unwrap()}>
            <ResultFacts result={result} />
        </AdminRecord>
    );
}

function DocumentDetails({ id, viewerId }: RecordPage) {
    const { currentData: doc, isFetching, isError } = useGetDocumentQuery({ id, viewerId });
    const [remove] = useDeleteDocumentsMutation();
    const [editing, setEditing] = useState(false);
    if (!doc || isError) return <RecordState loading={isFetching} section="documents" />;
    const download = portalResourceUrl(doc.downloadUrl);
    const preview = portalResourceUrl('/api/v1/documents/' + doc.id + '/preview' + (doc.mimeType === 'application/pdf' ? '#page=1&toolbar=0' : ''));

    return (
        <AdminRecord section="documents" title={doc.originalName} item="document"
            actions={download ? <Button href={download}>Download document</Button> : undefined}
            onEdit={doc.deletedAt ? undefined : () => setEditing(true)}
            onRemove={doc.deletedAt ? undefined : () => remove({ id }).unwrap()}>
            <PortalFacts heading="Document information" items={[
                { label: 'Owner', children: doc.userName ?? 'Name unavailable' }, { label: 'Kind', children: doc.kind },
                { label: 'Status', children: <AdminStatus>{doc.status}</AdminStatus> }, { label: 'Format', children: doc.mimeType },
                { label: 'File size', children: formatDocumentSize(doc.sizeBytes) }, { label: 'Uploaded', children: formatAdminDate(doc.createdAt) },
            ]} />
            <Card style={portalBorder} title={doc.mimeType === 'application/pdf' ? 'Document preview · Page 1' : 'Document preview'}>
                {doc.mimeType === 'application/pdf' && preview ?
                    <iframe key={doc.updatedAt} title="First page of the document" src={preview} loading="lazy"
                        style={{ width: '100%', height: 'min(75vh, 740px)', border: 0, borderRadius: 5 }} /> :
                    ['image/png', 'image/jpeg'].includes(doc.mimeType) && preview ?
                        <img key={doc.updatedAt} src={preview} alt={doc.originalName} loading="lazy"
                            style={{ display: 'block', maxWidth: '100%', maxHeight: 720, margin: 'auto', borderRadius: 5 }} /> :
                        <Alert showIcon type="info" message="Preview unavailable. Use Download document to open the file." />}
            </Card>
            {editing && <DocumentEditor document={doc} close={() => setEditing(false)} />}
        </AdminRecord>
    );
}

export function AdminUserDetails() { return <DetailsRoute>{props => <UserDetails key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>; }
export function AdminQuestionDetails() { return <DetailsRoute>{props => <QuestionDetails key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>; }
export function AdminTestDetails() { return <DetailsRoute>{props => <TestDetails key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>; }
export function AdminTestEdit() { return <DetailsRoute>{props => <EditTestPage key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>; }
export function AdminResultDetails() {
    const [search] = useSearchParams();
    if (search.get('view') === 'full') return <ReviewResult admin full />;
    return <DetailsRoute>{props => <ResultDetails key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>;
}
export function AdminDocumentDetails() { return <DetailsRoute>{props => <DocumentDetails key={props.viewerId + ':' + props.id} {...props} />}</DetailsRoute>; }
