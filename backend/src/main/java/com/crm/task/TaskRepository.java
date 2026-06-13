package com.crm.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface TaskRepository extends JpaRepository<TaskItem, Long> {

    List<TaskItem> findByCustomerIdOrderByDueDateAscIdDesc(Long customerId);

    @Query("""
            select t from TaskItem t
            where (:status is null or t.status = :status)
              and (:customerId is null or t.customerId = :customerId)
              and (:type is null or t.type = :type)
            order by
              case when t.status = com.crm.task.TaskItem$Status.PENDING then 0 else 1 end,
              t.dueDate asc nulls last,
              t.id desc
            """)
    List<TaskItem> search(@Param("status") TaskItem.Status status,
                          @Param("customerId") Long customerId,
                          @Param("type") TaskItem.Type type);

    @Query("select t from TaskItem t where t.status = com.crm.task.TaskItem$Status.PENDING and t.dueDate <= :today order by t.dueDate asc")
    List<TaskItem> findOverdueOrDueToday(@Param("today") LocalDate today);
}
