import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../shared/components/Button';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { isScheduleDate, todayInVietnam } from '../../../shared/utils/publicSchedule';
import { correctDateOfBirth } from '../services/adminUsersService';
import type { AdminUserRecord } from '../types/adminUsers.types';

interface AdminUserBirthModalProps {
  user: AdminUserRecord;
  onClose: () => void;
  onSaved: (user: AdminUserRecord) => void;
}

/** Sửa ngày sinh khách đã khai nhầm, vì khách không tự đổi được. */
export function AdminUserBirthModal({ user, onClose, onSaved }: AdminUserBirthModalProps) {
  const current = user.dateOfBirth?.slice(0, 10) ?? '';
  const [date, setDate] = useState(current);
  const save = useMutation({ mutationFn: () => correctDateOfBirth(user.id, date), onSuccess: onSaved });
  const isValid = isScheduleDate(date) && date <= todayInVietnam();
  // Đang lưu thì không cho đóng giữa chừng.
  const close = () => { if (!save.isPending) onClose(); };
  return (
    <Modal isOpen onClose={close} size="sm">
      <Modal.Header title={'Ngày sinh của ' + user.fullName} />
      <form
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (isValid && date !== current) save.mutate();
        }}
      >
        <Modal.Body className="space-y-3">
          <p>Hãy đối chiếu giấy tờ trước khi sửa. Mã giảm giá sinh nhật đã tặng trong năm vẫn được tính.</p>
          <Input label="Ngày sinh" type="date" max={todayInVietnam()} value={date} disabled={save.isPending} onChange={(event) => setDate(event.target.value)} />
          {save.isError && <p role="alert" className="text-surface-danger-text">{save.error.message}</p>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline" disabled={save.isPending} onClick={close}>Hủy</Button>
          <Button type="submit" disabled={!isValid || date === current} isLoading={save.isPending}>Lưu</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
