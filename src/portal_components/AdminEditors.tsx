import { Alert, AutoComplete, Button, Checkbox, Form, Input, Modal, Select } from 'antd';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PortalTheme, portalError } from './PortalPage';
import { useGetCurrentUserQuery } from '../slices/authAPI';
import { useCreateAdminUserMutation, useListUsersQuery, usePatchUserBasicsMutation, type UserResponse } from '../slices/userAPI';
import { useCreateQuestionMutation, useUpdateQuestionMutation, type QuestionResponse, type QuestionType } from '../slices/questionAPI';
import { useCreateDocumentMutation, useUpdateDocumentMutation, type DocumentResponse } from '../slices/documentAPI';

function EditorModal({ item, editing, loading, failed, close, submit, children }: {
    item: string; editing: boolean; loading: boolean; failed: unknown; close: () => void; submit: () => void; children: ReactNode;
}) {
    return (
        <PortalTheme>
            <Modal open centered className="portal-dialog" title={(editing ? 'Edit ' : 'Create ') + item}
                okText={editing ? 'Save changes' : 'Create ' + item}
                confirmLoading={loading} okButtonProps={{ disabled: loading }} cancelButtonProps={{ disabled: loading }}
                maskClosable={false} closable={!loading} keyboard={!loading} onOk={submit} onCancel={() => { if (!loading) close(); }}>
                {children}
                {!!failed && <Alert showIcon type="error" message={portalError(failed, 'The ' + item + ' could not be saved.')} />}
            </Modal>
        </PortalTheme>
    );
}

type UserInputs = { firstName: string; lastName: string; email: string; phoneNumber?: string; password: string };
export function UserEditor({ user, close }: { user?: UserResponse; close: () => void }) {
    const [form] = Form.useForm<UserInputs>();
    const [create, createState] = useCreateAdminUserMutation();
    const [update, updateState] = usePatchUserBasicsMutation();
    const busy = createState.isLoading || updateState.isLoading;

    async function submit(values: UserInputs) {
        if (busy) return;
        const basics = { firstName: values.firstName.trim(), lastName: values.lastName.trim(), phoneNumber: values.phoneNumber?.trim() || null };
        try {
            if (user) await update({ id: user.id, body: basics }).unwrap();
            else await create({ ...basics, email: values.email.trim(), password: values.password }).unwrap();
            close();
        } catch {
            // The request's error state is rendered below.
        }
    }

    return <EditorModal item="user" editing={!!user} loading={busy} failed={createState.error ?? updateState.error} close={close} submit={() => form.submit()}>
        <Form className="portal-editor-form" form={form} layout="vertical"
            initialValues={user ? { ...user, phoneNumber: user.phoneNumber ?? '' } : undefined} onFinish={submit}>
            <Form.Item name="firstName" label="First name" rules={[{ required: true, whitespace: true }]}>
                <Input maxLength={100} />
            </Form.Item>
            <Form.Item name="lastName" label="Last name" rules={[{ required: true, whitespace: true }]}>
                <Input maxLength={100} />
            </Form.Item>
            {!user && <Form.Item className="portal-editor-wide" name="email" label="Email address" rules={[{ required: true, type: 'email' }]}>
                <Input maxLength={255} />
            </Form.Item>}
            {user && <Form.Item className="portal-editor-wide" label="Email address"><Input readOnly value={user.email} /></Form.Item>}
            <Form.Item name="phoneNumber" label="Phone number" rules={[{ min: 5 }]}><Input maxLength={20} /></Form.Item>
            {!user && <>
                <Form.Item name="password" label="Initial password" rules={[{ required: true, min: 8 }, {
                    pattern: /^(?=.*[\p{Lu}])(?=.*\p{N})(?=.*[^\p{L}\p{N}\s]).+$/u,
                    message: 'Include an uppercase letter, a number, and a special character.',
                }]}><Input.Password maxLength={128} autoComplete="new-password" /></Form.Item>
                <p className="portal-editor-wide" style={{ color: '#4e6074' }}>Creates a student account. Your admin session stays signed in.</p>
            </>}
        </Form>
    </EditorModal>;
}

type QuestionInputs = { description: string; questionType: QuestionType; tag?: string; alternativesText?: string; correct?: number };
const questionImageLimitBytes = 5 * 1024 * 1024; // Same limit as the API upload middleware.

export function QuestionEditor({ question, close }: { question?: QuestionResponse; close: () => void }) {
    const [form] = Form.useForm<QuestionInputs>();
    const [image, setImage] = useState<File>();
    const imageInput = useRef<HTMLInputElement>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [notice, setNotice] = useState('');
    const [create, createState] = useCreateQuestionMutation();
    const [update, updateState] = useUpdateQuestionMutation();
    const type = Form.useWatch('questionType', form) ?? question?.questionType ?? 'alternatives';
    const alternatives = (Form.useWatch('alternativesText', form) ?? '').split('\n').map(choice => choice.trim()).filter(Boolean);
    const busy = createState.isLoading || updateState.isLoading;
    const imageTooLarge = !!image && image.size > questionImageLimitBytes;

    async function submit(values: QuestionInputs) {
        if (busy || imageTooLarge) return;
        setNotice('');
        const choice = values.questionType === 'alternatives';
        const choices = (values.alternativesText ?? '').split('\n').map(value => value.trim()).filter(Boolean);
        if (choice && (choices.length < 2 || choices.length > 20 || choices.some(option => option.length > 1000) ||
            values.correct === undefined || values.correct >= choices.length)) {
            setNotice('Enter 2–20 alternatives (at most 1,000 characters each) and choose the correct one.');
            return;
        }
        if (choice && new Set(choices.map(option => option.toLowerCase())).size !== choices.length) {
            setNotice('Alternatives must be unique.');
            return;
        }

        const body = new FormData();
        body.set('description', values.description.trim());
        body.set('questionType', values.questionType);
        body.set('tag', values.tag?.trim() || '');
        body.set('alternatives', JSON.stringify(choice ? choices : null));
        body.set('correctAlternativeIndex', choice ? String(values.correct) : 'null');
        if (image) body.set('image', image);
        else if (removeImage) body.set('removeImage', 'true');
        try {
            if (question) await update({ id: question.id, body }).unwrap();
            else await create(body).unwrap();
            close();
        } catch {
            // Keep the filled form visible.
        }
    }

    return <EditorModal item="question" editing={!!question} loading={busy} failed={createState.error ?? updateState.error} close={close} submit={() => form.submit()}>
        <Form className="portal-editor-form" form={form} layout="vertical" initialValues={{
            description: question?.description, tag: question?.tag, questionType: question?.questionType ?? 'alternatives',
            alternativesText: question?.alternatives?.join('\n'), correct: question?.correctAlternativeIndex ?? undefined,
        }} onFinish={submit}>
            <Form.Item className="portal-editor-wide" name="description" label="Question" rules={[{ required: true, whitespace: true }]}>
                <Input.TextArea rows={3} maxLength={5000} />
            </Form.Item>
            <Form.Item name="questionType" label="Answer type" rules={[{ required: true }]}>
                <Select options={[{ value: 'alternatives', label: 'Multiple choice' }, { value: 'openEnded', label: 'Open-ended' }]} />
            </Form.Item>
            <Form.Item name="tag" label="Tag"><Input maxLength={100} /></Form.Item>
            {type === 'alternatives' && <>
                <Form.Item className="portal-editor-wide" name="alternativesText" label="Alternatives (one per line)" rules={[{ required: true }]}>
                    <Input.TextArea rows={4} placeholder={'First choice\nSecond choice'} />
                </Form.Item>
                <Form.Item className="portal-editor-wide" name="correct" label="Correct alternative" rules={[{ required: true }]}>
                    <Select options={alternatives.map((label, index) => ({ label, value: index }))} />
                </Form.Item>
            </>}
            <Form.Item className="portal-editor-wide" label="Question image" validateStatus={imageTooLarge ? 'error' : undefined}
                help={imageTooLarge ? 'This image exceeds the 5 MB limit. Choose a smaller file or clear your selection.' : 'PNG or JPEG, up to 5 MB.'}>
                <input ref={imageInput} aria-label="Question image" type="file" accept="image/png,image/jpeg"
                    aria-invalid={imageTooLarge || undefined} onChange={event => setImage(event.target.files?.[0])} />
                {image && <Button type="link" size="small" onClick={() => {
                    if (imageInput.current) imageInput.current.value = '';
                    setImage(undefined);
                }}>Clear selection</Button>}
            </Form.Item>
            {!!question?.imageUrl && !image && <Checkbox className="portal-editor-wide" checked={removeImage}
                onChange={event => setRemoveImage(event.target.checked)}>Remove current image</Checkbox>}
            {!!notice && <Alert className="portal-editor-wide" type="warning" showIcon message={notice} style={{ marginTop: 10 }} />}
        </Form>
    </EditorModal>;
}

type DocumentInputs = { userId: number; kind: string; status: string };
type OwnerOption = { value: number; label: string };

export function DocumentEditor({ document, close }: { document?: DocumentResponse; close: () => void }) {
    const [form] = Form.useForm<DocumentInputs>();
    const [file, setFile] = useState<File>();
    const [missing, setMissing] = useState(false);
    const [create, createState] = useCreateDocumentMutation();
    const [update, updateState] = useUpdateDocumentMutation();
    const busy = createState.isLoading || updateState.isLoading;
    const { data: session } = useGetCurrentUserQuery();
    const adminId = session?.user.role === 'admin' ? session.user.id : undefined;
    const [ownerSearch, setOwnerSearch] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedOwner, setSelectedOwner] = useState<OwnerOption | undefined>(() => document ?
        { value: document.userId, label: document.userName ?? 'Name unavailable' } : undefined);
    const owners = useListUsersQuery({
        viewerId: adminId ?? 0, limit: 20, sort: 'name:asc', filter: searchTerm ? 'name:ilike:' + searchTerm : undefined,
    }, { skip: adminId === undefined });
    const ownerOptions: OwnerOption[] = (owners.currentData?.users ?? []).map(user => ({
        value: user.id, label: (user.firstName + ' ' + user.lastName).trim() || 'Name unavailable',
    }));
    if (selectedOwner && !ownerOptions.some(option => option.value === selectedOwner.value)) ownerOptions.unshift(selectedOwner);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearchTerm(ownerSearch.replace(/;/g, ' ').trim().slice(0, 100)), 250);
        return () => window.clearTimeout(timer);
    }, [ownerSearch]);

    async function submit(values: DocumentInputs) {
        if (busy) return;
        if (!document && !file) {
            setMissing(true);
            return;
        }
        const body = new FormData();
        body.set('userId', String(values.userId));
        body.set('kind', values.kind.trim());
        body.set('status', values.status.trim());
        if (file) body.set('file', file);
        try {
            if (document) await update({ id: document.id, body }).unwrap();
            else await create(body).unwrap();
            close();
        } catch {
            // Keep the form visible.
        }
    }

    return <EditorModal item="document" editing={!!document} loading={busy} failed={createState.error ?? updateState.error} close={close} submit={() => form.submit()}>
        <Form className="portal-editor-form" form={form} layout="vertical"
            initialValues={document ?? { kind: 'certificate', status: 'active' }} onFinish={submit}>
            <Form.Item className="portal-editor-wide" name="userId" label="Owner" rules={[{ required: true, message: 'Select an owner.' }]}>
                <Select<number, OwnerOption> showSearch filterOption={false} options={ownerOptions} onSearch={setOwnerSearch}
                    onChange={(_value, option) => { if (option && !Array.isArray(option)) setSelectedOwner(option); }}
                    loading={owners.isFetching} placeholder="Search by full name"
                    notFoundContent={owners.isError ? 'Could not load users' : owners.isFetching ? 'Searching…' : 'No matching users'} />
            </Form.Item>
            <Form.Item name="kind" label="Document kind" rules={[{ required: true, whitespace: true }]}>
                <AutoComplete maxLength={64} options={[{ value: 'certificate' }, { value: 'other' }]} />
            </Form.Item>
            <Form.Item name="status" label="Status" rules={[{ required: true, whitespace: true }]}>
                <Input maxLength={32} />
            </Form.Item>
            <Form.Item className="portal-editor-wide" label={document ? 'Replace file (optional)' : 'Upload file'}>
                <input aria-label="Document file" type="file" accept="application/pdf,image/png,image/jpeg"
                    onChange={event => { setFile(event.target.files?.[0]); setMissing(false); }} />
            </Form.Item>
            {missing && <Alert className="portal-editor-wide" type="warning" showIcon message="Choose a file to upload." />}
        </Form>
    </EditorModal>;
}
