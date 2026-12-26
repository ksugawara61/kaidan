#!/usr/bin/env bash
# GitHub Pages に置くサイトの中身を、gh-pages ブランチに 1 コミットだけで持つ。
# ゲーム（ルート）・道中（dochu/）・main の Storybook（storybook/）・PR の preview（pr/<番号>/）を
# 別々の workflow が書き換えるので、そのたびに最新の gh-pages の上に変更を重ね、
# 親のないコミットに作り直して --force-with-lease で置き換える（履歴を貯めない）。
# 同時に書いて負けたら、取り直してやり直す。
#
# 使い方: pages-branch.sh <コミットメッセージ> <操作>...
#   put <元ディレクトリ> <置き先>  置き先を元ディレクトリの中身で置き換える。
#                                置き先が . のときは、pr/・storybook/・dochu/ を残してルートを置き換える
#   rm <置き先>                   置き先を消す
#
# 変わったかどうかを $GITHUB_OUTPUT の changed=true|false に書く。
set -euo pipefail

BRANCH=gh-pages
# ルートを置き換えても消さないディレクトリ（ゲーム以外の置き場所）
PRESERVED=(pr storybook dochu)

message=$1
shift
ops=("$@")

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# 置き先は pr/123/storybook のような相対パスだけを受け付ける
check_dest() {
  if [[ "$1" != "." && ! "$1" =~ ^[a-z0-9-]+(/[a-z0-9-]+)*$ ]]; then
    echo "::error::置き先 '$1' は使えません" >&2
    exit 1
  fi
}

apply_ops() {
  local site=$1
  local i=0
  while ((i < ${#ops[@]})); do
    case ${ops[i]} in
      put)
        local src=${ops[i + 1]} dest=${ops[i + 2]}
        check_dest "$dest"
        if [[ "$dest" == "." ]]; then
          local keep=()
          for name in "${PRESERVED[@]}"; do keep+=(! -name "$name"); done
          find "$site" -mindepth 1 -maxdepth 1 "${keep[@]}" -exec rm -rf {} +
        else
          rm -rf "${site:?}/$dest"
          mkdir -p "$site/$dest"
        fi
        cp -R "$src/." "$site/$dest/"
        i=$((i + 3))
        ;;
      rm)
        check_dest "${ops[i + 1]}"
        rm -rf "${site:?}/${ops[i + 1]}"
        i=$((i + 2))
        ;;
      *)
        echo "::error::知らない操作 '${ops[i]}'" >&2
        exit 1
        ;;
    esac
  done
}

export GIT_AUTHOR_NAME="github-actions[bot]"
export GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_NAME=$GIT_AUTHOR_NAME
export GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL

for attempt in 1 2 3 4 5; do
  site="$work/site"
  rm -rf "$site" "$work/index"
  mkdir -p "$site"
  if git fetch --quiet --depth=1 origin "refs/heads/$BRANCH"; then
    base=$(git rev-parse FETCH_HEAD)
    git archive "$base" | tar -x -C "$site"
  else
    base=""
  fi

  apply_ops "$site"

  # gh-pages がまだなく、置くものもない（PR を閉じただけなど）ときは作らない
  if [[ -z "$base" && -z "$(ls -A "$site")" ]]; then
    echo "gh-pages はまだなく、置くものもありません"
    echo "changed=false" >>"${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi

  tree=$(
    export GIT_INDEX_FILE="$work/index"
    git --work-tree="$site" add --all --force -- :/
    git write-tree
  )
  if [[ -n "$base" && "$tree" == "$(git rev-parse "$base^{tree}")" ]]; then
    echo "gh-pages は変わりませんでした"
    echo "changed=false" >>"${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi

  commit=$(git commit-tree "$tree" -m "$message")
  if git push --quiet --force-with-lease="refs/heads/$BRANCH:$base" \
    origin "$commit:refs/heads/$BRANCH"; then
    echo "gh-pages を更新しました（$message）"
    echo "changed=true" >>"${GITHUB_OUTPUT:-/dev/null}"
    exit 0
  fi
  echo "gh-pages の更新が重なりました。取り直します（$attempt 回目）"
  sleep $((attempt * 3))
done

echo "::error::gh-pages を更新できませんでした" >&2
exit 1
