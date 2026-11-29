"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createCategory, type CreateCategoryState } from "@/lib/category-actions";

/** 카테고리 칩 줄 맨 끝의 [+ 카테고리 추가] 버튼과 대화상자. */
export function AddCategoryDialog({ triggerClassName }: { triggerClassName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={triggerClassName}>
        <Plus className="size-3.5" aria-hidden />
        카테고리 추가
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {/* 대화상자를 닫으면 폼이 사라지므로, 다시 열 때 입력값과 오류가 초기화된다. */}
        <AddCategoryForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

const initialState: CreateCategoryState = { status: "idle" };

function AddCategoryForm({ onSuccess }: { onSuccess: () => void }) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [state, dispatch, pending] = useActionState(
    async (prev: CreateCategoryState, formData: FormData) => {
      const result = await createCategory(prev, formData);
      if (result.status === "success") {
        toast.success(`'${result.name}' 카테고리를 추가했습니다.`);
        onSuccess();
      }
      return result;
    },
    initialState,
  );

  const nameError = state.status === "error" && state.field === "name" ? state.message : null;
  const formError = state.status === "error" && state.field === "form" ? state.message : null;

  // 이름 오류가 나면 바로 고칠 수 있게 입력창으로 포커스를 옮긴다.
  useEffect(() => {
    if (nameError) nameInputRef.current?.focus();
  }, [nameError, state]);

  // <form action>을 쓰면 제출 뒤 입력값이 지워지므로, 직접 제출해서 오류가 나도 값을 남긴다.
  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>카테고리 추가</DialogTitle>
        <DialogDescription className="break-keep">
          추가한 카테고리는 다음 뉴스 가져오기부터 분류에 쓰입니다.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="category-name">이름</Label>
        <Input
          ref={nameInputRef}
          id="category-name"
          name="name"
          maxLength={50}
          autoComplete="off"
          placeholder="예: 로보틱스"
          aria-required="true"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "category-name-error" : undefined}
        />
        {nameError && (
          <p id="category-name-error" className="text-sm text-destructive">
            {nameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="category-description">
          설명 <span className="font-normal text-muted-foreground">(선택)</span>
        </Label>
        <Textarea
          id="category-description"
          name="description"
          rows={3}
          placeholder="예: 로봇, 자율주행, 물리 AI 관련 기사"
          aria-describedby="category-description-help"
        />
        <p id="category-description-help" className="text-sm text-muted-foreground">
          Claude가 기사를 분류할 때 참고합니다.
        </p>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={pending} />}>취소</DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden />
              추가 중…
            </>
          ) : (
            "추가"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
