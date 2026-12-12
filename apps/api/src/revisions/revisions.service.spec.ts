import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  MAX_AUTOMATIC_REVISIONS,
  newDocumentSchema,
  newRevisionSchema,
  type DocumentDetails,
  type NewRevision,
} from '@resume-builder/core';

import { FixedClock } from '../../test/fakes/fixed-clock.ts';
import { InMemoryDocumentsRepository } from '../../test/fakes/in-memory-documents.repository.ts';
import { InMemoryProfileRepository } from '../../test/fakes/in-memory-profile.repository.ts';
import { InMemoryRevisionsRepository } from '../../test/fakes/in-memory-revisions.repository.ts';
import { NotFoundError } from '../common/domain-error.ts';
import { DocumentsService } from '../documents/documents.service.ts';
import { ProfileService } from '../profile/profile.service.ts';
import { RevisionsService } from './revisions.service.ts';

const userId = 'user-1';
const otherUserId = 'user-2';

describe('RevisionsService', () => {
  let documents: DocumentsService;
  let service: RevisionsService;
  let document: DocumentDetails;

  beforeEach(async () => {
    documents = new DocumentsService(
      new InMemoryDocumentsRepository(),
      new ProfileService(new InMemoryProfileRepository()),
      new FixedClock(new Date('2026-06-15T12:00:00Z')),
    );
    service = new RevisionsService(new InMemoryRevisionsRepository(), documents);
    document = await documents.create(userId, newDocumentSchema.parse({ title: 'CV' }));
  });

  const save = (revision: Omit<NewRevision, 'snapshot'>, owner = userId) =>
    service.create(
      owner,
      document.id,
      newRevisionSchema.parse({ ...revision, snapshot: document.content }),
    );

  it('saves a revision and returns its snapshot', async () => {
    const saved = await save({ kind: 'MANUAL', label: 'Sent to Spotify' });

    expect(saved).toMatchObject({ kind: 'MANUAL', label: 'Sent to Spotify' });
    await expect(service.get(userId, document.id, saved.id)).resolves.toMatchObject({
      id: saved.id,
      snapshot: document.content,
    });
  });

  it('lists revisions newest first, without snapshots', async () => {
    await save({ kind: 'MANUAL', label: 'First' });
    await save({ kind: 'AUTO' });

    const list = await service.list(userId, document.id);

    expect(list.map((revision) => revision.label)).toEqual([null, 'First']);
    expect(list[0]).not.toHaveProperty('snapshot');
  });

  it(`keeps the ${String(MAX_AUTOMATIC_REVISIONS)} newest automatic revisions and every manual one`, async () => {
    await save({ kind: 'MANUAL', label: 'Kept' });
    for (let index = 0; index < MAX_AUTOMATIC_REVISIONS + 2; index += 1) {
      await save({ kind: 'AUTO', label: `Auto ${String(index)}` });
    }

    const list = await service.list(userId, document.id);

    const automatic = list.filter((revision) => revision.kind === 'AUTO');
    expect(automatic).toHaveLength(MAX_AUTOMATIC_REVISIONS);
    expect(automatic.at(-1)?.label).toBe('Auto 2');
    expect(list.filter((revision) => revision.kind === 'MANUAL')).toHaveLength(1);
  });

  it('deletes a revision', async () => {
    const saved = await save({ kind: 'MANUAL', label: 'Old' });

    await service.delete(userId, document.id, saved.id);

    await expect(service.get(userId, document.id, saved.id)).rejects.toThrow(NotFoundError);
    await expect(service.delete(userId, document.id, saved.id)).rejects.toThrow(NotFoundError);
  });

  it("treats another user's document as missing", async () => {
    const saved = await save({ kind: 'MANUAL', label: 'Mine' });

    await expect(service.list(otherUserId, document.id)).rejects.toThrow(NotFoundError);
    await expect(service.get(otherUserId, document.id, saved.id)).rejects.toThrow(NotFoundError);
    await expect(save({ kind: 'MANUAL', label: 'Theirs' }, otherUserId)).rejects.toThrow(
      NotFoundError,
    );
    await expect(service.delete(otherUserId, document.id, saved.id)).rejects.toThrow(NotFoundError);
  });
});
